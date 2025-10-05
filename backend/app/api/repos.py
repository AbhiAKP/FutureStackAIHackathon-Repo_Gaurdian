
from fastapi import APIRouter, UploadFile, File, HTTPException
from uuid import uuid4
from pathlib import Path
import shutil, zipfile, os

router = APIRouter(prefix="/api/repos", tags=["repos"])

WORKSPACE = Path(os.getenv("WORKSPACE_DIR", "storage/workspace"))
WORKSPACE.mkdir(parents=True, exist_ok=True)

@router.post("/upload")
async def upload_repo(zip_file: UploadFile = File(...)):
    repo_id = str(uuid4())
    repo_path = WORKSPACE / repo_id
    repo_path.mkdir(parents=True, exist_ok=True)

    zip_dest = repo_path / zip_file.filename
    with open(zip_dest, "wb") as f:
        shutil.copyfileobj(zip_file.file, f)
    try:
        with zipfile.ZipFile(zip_dest, "r") as zf:
            zf.extractall(repo_path)
    except zipfile.BadZipFile:
        raise HTTPException(status_code=400, detail="Invalid ZIP file")

    return {"repo_id": repo_id, "path": str(repo_path)}
