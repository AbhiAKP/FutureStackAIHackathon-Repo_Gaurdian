
from fastapi import APIRouter, HTTPException, Response
from fastapi.responses import FileResponse
from pathlib import Path
import os, zipfile, json
from io import BytesIO
import asyncio

router = APIRouter(prefix="/api/export", tags=["export"])
ARTIFACTS = Path(os.getenv("ARTIFACTS_DIR", "storage/artifacts"))
WORKSPACE = Path(os.getenv("WORKSPACE_DIR", "storage/workspace"))

@router.get("/zip/{scan_id}")
async def export_zip(scan_id: str):
    scan_file = ARTIFACTS / f"{scan_id}.json"
    if not scan_file.exists():
        raise HTTPException(status_code=404, detail="Scan not found")

    data = json.loads(scan_file.read_text())
    repo_url = data.get("repo_url", "")
    if not repo_url:
        raise HTTPException(status_code=400, detail="Missing repo_url in scan data")
    
    repo_path = WORKSPACE / repo_url.split('/')[-1].replace('.git', '')
    if not repo_path.exists():
        raise HTTPException(status_code=404, detail="Repository not found")

    # Create in-memory zip
    zip_buffer = BytesIO()
    with zipfile.ZipFile(zip_buffer, "w", zipfile.ZIP_DEFLATED) as zf:
        # Add scan results
        zf.write(scan_file, f"{scan_id}.json")
        
        # Add reports
        zf.writestr(f"{scan_id}.html", await get_report_html(scan_id))
        zf.writestr(f"{scan_id}.json", await get_report_json(scan_id))
        zf.writestr(f"{scan_id}.pdf", await get_report_pdf(scan_id))
        
        # Add fix artifacts if available
        fix_plan = ARTIFACTS / f"{scan_id}_fix_plan.json"
        if fix_plan.exists():
            zf.write(fix_plan, f"{scan_id}_fix_plan.json")
        
        fix_zip = ARTIFACTS / f"fix_{scan_id}.zip"
        if fix_zip.exists():
            zf.write(fix_zip, f"fix_{scan_id}.zip")
        
        # Add repository files
        for root, _, files in os.walk(repo_path):
            for f in files:
                full = Path(root) / f
                rel = full.relative_to(WORKSPACE)
                zf.write(full, f"repo/{rel}")
    
    zip_buffer.seek(0)
    return Response(
        content=zip_buffer.getvalue(),
        media_type="application/zip",
        headers={"Content-Disposition": f"attachment; filename=export_{scan_id}.zip"}
    )

async def get_report_html(scan_id: str):
    from ..api.report import render_report
    return await render_report(scan_id)

async def get_report_json(scan_id: str):
    from ..api.report import get_report_json
    response = await get_report_json(scan_id)
    return json.dumps(response.body)

async def get_report_pdf(scan_id: str):
    from ..api.report import render_report_pdf
    response = await render_report_pdf(scan_id)
    return response.body
