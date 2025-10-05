#!/usr/bin/env python3
"""
Script to clone a sample vulnerable repository for demo purposes.
"""
import os
import subprocess
import sys
from pathlib import Path

def clone_sample_repo():
    """Clone the sample vulnerable repository to the workspace."""
    workspace_dir = Path("repo-guardian/backend/app/storage/workspace")
    sample_repo_dir = workspace_dir / "sample-vulnerable-app"
    
    # Create workspace directory if it doesn't exist
    workspace_dir.mkdir(parents=True, exist_ok=True)
    
    if sample_repo_dir.exists():
        print(f"Sample repository already exists at {sample_repo_dir}")
        return sample_repo_dir
    
    print("Cloning sample vulnerable repository...")
    repo_url = "https://github.com/abhishek-ai/vulnerable-node-app.git"
    
    try:
        subprocess.run([
            "git", "clone", repo_url, str(sample_repo_dir)
        ], check=True, capture_output=True)
        print(f"Successfully cloned sample repository to {sample_repo_dir}")
        return sample_repo_dir
    except subprocess.CalledProcessError as e:
        print(f"Failed to clone repository: {e.stderr.decode()}")
        sys.exit(1)
    except Exception as e:
        print(f"Unexpected error: {str(e)}")
        sys.exit(1)

if __name__ == "__main__":
    clone_sample_repo()
