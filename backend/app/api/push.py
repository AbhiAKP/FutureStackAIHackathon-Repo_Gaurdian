
from fastapi import APIRouter, HTTPException, Query
from pathlib import Path
import subprocess, os

router = APIRouter(prefix="/api/push", tags=["push"])
WORKSPACE = Path(os.getenv("WORKSPACE_DIR", "storage/workspace"))

@router.post("")
async def push_changes(repo_id: str = Query(...), remote_url: str = Query(...)):
    repo_path = WORKSPACE / repo_id
    if not repo_path.exists():
        raise HTTPException(status_code=404, detail="Repo not found")

    try:
        subprocess.run(["git", "init"], cwd=repo_path, check=True)
        subprocess.run(["git", "checkout", "-b", "repo-guardian-fix"], cwd=repo_path, check=True)
        subprocess.run(["git", "add", "."], cwd=repo_path, check=True)
        subprocess.run(["git", "commit", "-m", "Repo Guardian fixes"], cwd=repo_path, check=True)
        subprocess.run(["git", "remote", "add", "origin", remote_url], cwd=repo_path, check=False)
        subprocess.run(["git", "push", "-u", "origin", "repo-guardian-fix"], cwd=repo_path, check=False)
        return {"status": "success", "branch": "repo-guardian-fix"}
    except Exception as e:
        return {"status": "simulated", "message": str(e)}
