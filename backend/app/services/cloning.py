import subprocess
import sys
from pathlib import Path
from typing import Optional
import logging
import os

logger = logging.getLogger(__name__)

WORKSPACE = Path(os.getenv("WORKSPACE_DIR", "storage/workspace"))

async def clone_repository(url: str, target_path: Path) -> None:
    """
    Clone a repository from the given URL to the target path.
    
    Args:
        url: The repository URL (GitHub/GitLab)
        target_path: The local path where the repository should be cloned
        
    Raises:
        subprocess.CalledProcessError: If the clone operation fails
        ValueError: If the URL is invalid
    """
    # Validate URL
    if not url.startswith(("http://", "https://")):
        raise ValueError(f"Invalid URL format: {url}")
    
    if not any(host in url for host in ["github.com", "gitlab.com"]):
        raise ValueError(f"Unsupported git provider: {url}")
    
    # Create parent directories if they don't exist
    target_path.parent.mkdir(parents=True, exist_ok=True)
    
    try:
        # Clone the repository
        result = subprocess.run(
            ["git", "clone", url, str(target_path)],
            capture_output=True,
            text=True,
            timeout=300  # 5 minute timeout
        )
        
        if result.returncode != 0:
            error_msg = result.stderr.strip()
            logger.error(f"Git clone failed for {url}: {error_msg}")
            raise subprocess.CalledProcessError(
                returncode=result.returncode,
                cmd=result.args,
                stderr=error_msg
            )
            
        logger.info(f"Successfully cloned repository from {url} to {target_path}")
        
    except subprocess.TimeoutExpired:
        logger.error(f"Git clone timed out for {url}")
        raise Exception(f"Git clone operation timed out for {url}")
    except Exception as e:
        logger.error(f"Failed to clone repository from {url}: {str(e)}")
        raise

def get_repo_path(repo_url: str) -> Path:
    """
    Get the local path for a repository based on its URL.
    
    Args:
        repo_url: The repository URL (GitHub/GitLab)
        
    Returns:
        Path: The local path where the repository is stored
    """
    # Create a deterministic path based on the repo URL
    repo_id = repo_url.replace("https://", "").replace("http://", "").replace("/", "_")
    return WORKSPACE / repo_id
