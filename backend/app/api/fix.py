
from fastapi import APIRouter, HTTPException, Query, Response
from pathlib import Path
import os, json, zipfile
from io import BytesIO
from ..llm import client
from ..services.cloning import get_repo_path

router = APIRouter(prefix="/api/fix", tags=["fix"])

ARTIFACTS = Path(os.getenv("ARTIFACTS_DIR", "storage/artifacts"))
WORKSPACE = Path(os.getenv("WORKSPACE_DIR", "storage/workspace"))

@router.post("/plan")
async def plan_fix(scan_id: str = Query(...)):
    """Generate a fix plan using the patch-generator MCP server."""
    f = ARTIFACTS / f"{scan_id}.json"
    if not f.exists():
        raise HTTPException(status_code=404, detail="Scan not found")
    
    data = json.loads(f.read_text())
    findings = data.get("findings", [])
    summary = client.summarize_findings(findings)
    patches = client.generate_patch(findings)
    
    # Save fix plan for later application
    plan_data = {
        "scan_id": scan_id,
        "summary": summary,
        "patches": patches,
        "repo_url": data.get("repo_url", "")
    }
    with open(ARTIFACTS / f"{scan_id}_fix_plan.json", 'w') as plan_file:
        json.dump(plan_data, plan_file)
    
    return plan_data

@router.post("/apply")
async def apply_fix(
    scan_id: str = Query(...),
    dry_run: bool = Query(False)
):
    """Apply security patches to the repository with validation."""
    # Get scan data to find repo path
    f = ARTIFACTS / f"{scan_id}.json"
    if not f.exists():
        raise HTTPException(status_code=404, detail="Scan not found")
    
    data = json.loads(f.read_text())
    repo_url = data.get("repo_url", "")
    if not repo_url:
        raise HTTPException(status_code=400, detail="Missing repo_url in scan data")
    
    repo_path = get_repo_path(repo_url)
    if not repo_path.exists():
        raise HTTPException(status_code=404, detail="Repository not found in workspace")
    
    # Get patch plan
    plan_f = ARTIFACTS / f"{scan_id}_fix_plan.json"
    if not plan_f.exists():
        raise HTTPException(status_code=404, detail="Fix plan not generated. Run /plan first.")
    
    plan = json.loads(plan_f.read_text())
    patches = plan.get("patches", [])
    
    # Apply patches
    applied_patches = []
    for patch in patches:
        file_path = repo_path / patch["file_path"]
        if not file_path.exists():
            continue
            
        # Validate old content matches
        with open(file_path, 'r') as f:
            current_content = f.read()
        if current_content != patch["old_content"]:
            # Content has changed, cannot apply safely
            continue
            
        if not dry_run:
            # Apply new content
            with open(file_path, 'w') as f:
                f.write(patch["new_content"])
        
        applied_patches.append({
            "file_path": patch["file_path"],
            "diff": patch["diff"]
        })
    
    # Create diff.zip bundle
    zip_buffer = BytesIO()
    with zipfile.ZipFile(zip_buffer, 'w', zipfile.ZIP_DEFLATED) as zipf:
        for patch in applied_patches:
            zipf.writestr(patch["file_path"] + ".diff", patch["diff"])
    
    zip_buffer.seek(0)
    
    return Response(
        content=zip_buffer.getvalue(),
        media_type="application/zip",
        headers={"Content-Disposition": f"attachment; filename=fix_{scan_id}.zip"}
    )
