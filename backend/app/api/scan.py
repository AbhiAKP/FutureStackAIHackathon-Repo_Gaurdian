
from fastapi import APIRouter, HTTPException, Query, Body
from uuid import uuid4
import os, json
import asyncio
from pathlib import Path
from ..services.job_queue import scan_job

router = APIRouter(prefix="/api/scan", tags=["scan"])

# Import cloning utilities
from ..services.cloning import clone_repository, get_repo_path

ARTIFACTS = Path(os.getenv("ARTIFACTS_DIR", "storage/artifacts"))
ARTIFACTS.mkdir(parents=True, exist_ok=True)

@router.post("")
async def run_scan(repo_id: str = Query(...)):
    """
    Existing endpoint that accepts a repository identifier (repo_id) directly.
    """
    # This endpoint remains for backward compatibility.
    scan_id = str(uuid4())
    repo_path = Path("storage/workspace") / repo_id
    if not repo_path.exists():
        raise HTTPException(status_code=404, detail="Repo not found")

    # Queue the scan job to run in the background
    asyncio.create_task(scan_job(scan_id, repo_id, {}))

    # Return immediate response with scan_id
    return {"scan_id": scan_id, "status": "queued", "repo_id": repo_id}

# New endpoint to accept a repository URL, clone it, and start a scan
@router.post("/url")
async def run_scan_url(payload: dict = Body(...)):
    """
    Accepts a JSON payload with a 'repoUrl' field.
    Clones the repository, then queues a scan job.
    Returns the scan_id for tracking.
    """
    repo_url = payload.get("repoUrl")
    if not repo_url:
        raise HTTPException(status_code=400, detail="Missing 'repoUrl' in request body")
    
    # Determine deterministic repo_id and path
    # repo_id should be in the format: github.com_owner_repo
    if "github.com" in repo_url:
        # Extract owner and repo name from GitHub URL
        parts = repo_url.rstrip("/").split("/")
        if len(parts) >= 2:
            owner = parts[-2]
            repo = parts[-1]
            if repo.endswith(".git"):
                repo = repo[:-4]
            repo_id = f"github.com_{owner}_{repo}"
        else:
            repo_id = repo_url.replace("https://", "").replace("http://", "").replace("/", "_")
    else:
        repo_id = repo_url.replace("https://", "").replace("http://", "").replace("/", "_")
    
    repo_path = get_repo_path(repo_url)
    
    # Clone repository if not already present
    if not repo_path.exists():
        try:
            await clone_repository(repo_url, repo_path)
        except Exception as e:
            raise HTTPException(status_code=500, detail=f"Failed to clone repository: {str(e)}")
    
    # Queue scan job
    scan_id = str(uuid4())
    asyncio.create_task(scan_job(scan_id, repo_id, {}))
    return {"scan_id": scan_id, "status": "queued", "repo_id": repo_id}
@router.get("/{scan_id}/status")
async def get_scan_status(scan_id: str):
    """Get the status of a scan job."""
    f = ARTIFACTS / f"{scan_id}.json"
    if f.exists():
        result = json.loads(f.read_text())
        if "findings" in result:
            return {"scan_id": scan_id, "status": "completed"}
        else:
            return {"scan_id": scan_id, "status": "running"}
    return {"scan_id": scan_id, "status": "not_found"}

@router.get("/{scan_id}/results")
async def get_results(scan_id: str):
    """Get the results of a completed scan."""
    f = ARTIFACTS / f"{scan_id}.json"
    if not f.exists():
        raise HTTPException(status_code=404, detail="Scan not found")
    
    result = json.loads(f.read_text())
    if "findings" not in result:
        raise HTTPException(status_code=400, detail="Scan not completed yet")
        
    return result
