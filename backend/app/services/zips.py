import zipfile
import tempfile
from pathlib import Path
from typing import AsyncGenerator
import logging

logger = logging.getLogger(__name__)

async def extract_zip(file, target_path: Path) -> None:
    """
    Extract a ZIP file to the target path.
    
    Args:
        file: The uploaded ZIP file
        target_path: The local path where the ZIP should be extracted
        
    Raises:
        zipfile.BadZipFile: If the file is not a valid ZIP
        PermissionError: If there's insufficient permissions to write
        Exception: For any other extraction errors
    """
    # Create parent directories if they don't exist
    target_path.mkdir(parents=True, exist_ok=True)
    
    try:
        # Read the uploaded file
        contents = await file.read()
        
        # Create a temporary file to work with
        with tempfile.NamedTemporaryFile(suffix=".zip", delete=False) as tmp_file:
            tmp_file.write(contents)
            tmp_path = tmp_file.name
        
        try:
            # Extract the ZIP file
            with zipfile.ZipFile(tmp_path, 'r') as zip_ref:
                # Extract all contents to target path
                zip_ref.extractall(target_path)
                
            logger.info(f"Successfully extracted ZIP to {target_path}")
            
        finally:
            # Clean up temporary file
            Path(tmp_path).unlink(missing_ok=True)
            
    except zipfile.BadZipFile as e:
        logger.error(f"Invalid ZIP file: {str(e)}")
        raise
    except PermissionError as e:
        logger.error(f"Permission denied when extracting ZIP: {str(e)}")
        raise
    except Exception as e:
        logger.error(f"Failed to extract ZIP file: {str(e)}")
        raise

async def create_scan_zip(scan_id: str, artifacts_dir: str = "storage/artifacts") -> bytes:
    """
    Create a ZIP file containing all scan results for a specific scan ID.
    
    Args:
        scan_id: The ID of the scan to bundle results for
        artifacts_dir: The directory where scanner outputs are stored
        
    Returns:
        bytes: The ZIP file contents
    """
    artifacts_path = Path(artifacts_dir)
    
    # Create a temporary file to store the ZIP
    with tempfile.NamedTemporaryFile(suffix=".zip", delete=False) as tmp_file:
        tmp_path = tmp_file.name
    
    try:
        # Create the ZIP file
        with zipfile.ZipFile(tmp_path, 'w') as zip_ref:
            # Add the main scan result file
            scan_file = artifacts_path / f"{scan_id}.json"
            if scan_file.exists():
                zip_ref.write(scan_file, f"{scan_id}.json")
            
            # Add all scan-specific files
            for scanner in ["gitleaks", "trivy", "semgrep", "scorecard", "cosign"]:
                scanner_file = artifacts_path / f"{scan_id}_{scanner}.json"
                if scanner_file.exists():
                    zip_ref.write(scanner_file, f"{scan_id}_{scanner}.json")
        
        # Read the ZIP file contents
        with open(tmp_path, 'rb') as f:
            zip_contents = f.read()
            
        return zip_contents
        
    finally:
        # Clean up temporary file
        Path(tmp_path).unlink(missing_ok=True)
