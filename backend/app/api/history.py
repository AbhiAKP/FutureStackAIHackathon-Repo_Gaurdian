
from fastapi import APIRouter
from pathlib import Path
import os, json

router = APIRouter(prefix="/api/history", tags=["history"])
ARTIFACTS = Path(os.getenv("ARTIFACTS_DIR", "storage/artifacts"))

@router.get("/{repo_id}")
async def get_history(repo_id: str):
    f = ARTIFACTS / "history.json"
    if not f.exists():
        return []
    history = json.loads(f.read_text())
    return [h for h in history if h["repo_id"] == repo_id]
