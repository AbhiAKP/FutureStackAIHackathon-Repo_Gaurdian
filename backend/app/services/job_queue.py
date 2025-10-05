import asyncio
import json
import os
import logging
from typing import Dict
from pathlib import Path
from datetime import datetime
from app.llm.client import get_mcp_client

logger = logging.getLogger(__name__)

ARTIFACTS = Path(os.getenv("ARTIFACTS_DIR", "storage/artifacts"))
ARTIFACTS.mkdir(parents=True, exist_ok=True)

# MCP Gateway URL from environment
MCP_GATEWAY_URL = os.getenv("MCP_GATEWAY_URL", "http://mcp-gateway:8081")

async def scan_job(scan_id: str, repo_id: str, options: Dict[str, bool]) -> None:
    """
    Implementation of a background scan job that orchestrates individual scanner containers
    through the MCP Gateway.

    This function:
    1. Queues the scan request.
    2. Calls MCP Gateway to run each security scanner.
    3. Aggregates results from all scanners.
    4. Updates scan status for the API endpoints.
    """
    repo_path = Path("storage/workspace") / repo_id
    if not repo_path.exists():
        raise FileNotFoundError(f"Repository path does not exist: {repo_path}")

    try:
        # Extract the actual repo URL from the repo_id
        # repo_id is in the format: github.com_owner_repo
        if repo_id and "_" in repo_id:
            # Convert from github.com_owner_repo to https://github.com/owner/repo
            parts = repo_id.split("_")
            if len(parts) >= 3:
                domain = parts[0]
                owner = parts[1]
                repo = "_".join(parts[2:])  # Handle repo names with underscores
                repo_url = f"https://{domain}/{owner}/{repo}"
            else:
                repo_url = f"https://github.com/{repo_id}"
        else:
            repo_url = f"https://github.com/{repo_id}" if repo_id else ""

        # Run individual scanners through MCP Gateway using MCP client
        scanner_results = {}
        
        # Get MCP client
        mcp_client = await get_mcp_client()
        
        # Define scanner configurations
        scanners = [
            {
                "name": "gitleaks",
                "tool_name": "gitleaks-scanner",
                "params": {
                    "repoPath": str(repo_path),
                    "scanId": scan_id
                }
            },
            {
                "name": "trivy",
                "tool_name": "trivy-scanner",
                "params": {
                    "repoPath": str(repo_path),
                    "scanId": scan_id,
                    "repoUrl": repo_url
                }
            },
            {
                "name": "semgrep",
                "tool_name": "semgrep-scanner",
                "params": {
                    "repoPath": str(repo_path),
                    "scanId": scan_id
                }
            },
            {
                "name": "scorecard",
                "tool_name": "scorecard-scanner",
                "params": {
                    "repoPath": str(repo_path),
                    "scanId": scan_id,
                    "repoUrl": repo_url
                }
            },
            {
                "name": "cosign",
                "tool_name": "cosign-scanner",
                "params": {
                    "repoPath": str(repo_path),
                    "scanId": scan_id,
                    "imageName": f"{repo_id}:latest",
                    "certificateIdentity": os.getenv("CERTIFICATE_IDENTITY", "https://github.com/nginx/nginx"),
                    "certificateOidcIssuer": os.getenv("CERTIFICATE_OIDC_ISSUER", "https://token.actions.githubusercontent.com")
                }
            }
        ]
        
        # Execute each scanner
        for scanner in scanners:
            try:
                logger.info(f"Calling MCP Gateway for {scanner['name']} scanner with scan_id: {scan_id}")
                
                # Call the MCP tool
                result = await mcp_client.call_tool(
                    tool_name=scanner["tool_name"],
                    **scanner["params"]
                )
                
                scanner_results[scanner["name"]] = {
                    "success": True,
                    "exit_code": 0,
                    "output": result,
                    "error": None
                }
                
            except Exception as e:
                scanner_results[scanner["name"]] = {
                    "success": False,
                    "error": str(e),
                    "exit_code": -1
                }

        # Parse individual scanner results and convert to unified finding format
        findings = []
        
        # Parse Gitleaks results
        gitleaks_file = ARTIFACTS / f"{scan_id}_gitleaks.json"
        if gitleaks_file.exists():
            try:
                with open(gitleaks_file, 'r') as f:
                    gitleaks_data = json.load(f)
                    for finding in gitleaks_data.get("findings", []):
                        findings.append({
                            "tool": "gitleaks",
                            "file": finding.get("file", ""),
                            "line": finding.get("startLine", 0),
                            "severity": "HIGH",
                            "description": finding.get("description", "Potential secret leak detected"),
                            "recommendation": "Remove or secure the sensitive information"
                        })
            except Exception as e:
                logger.error(f"Error parsing gitleaks results: {e}")

        # Parse Trivy results
        trivy_file = ARTIFACTS / f"{scan_id}_trivy.json"
        if trivy_file.exists():
            try:
                with open(trivy_file, 'r') as f:
                    trivy_data = json.load(f)
                    # Handle filesystem vulnerabilities
                    fs_data = trivy_data.get("filesystem", {})
                    if isinstance(fs_data, str):
                        fs_data = json.loads(fs_data)
                    for result_item in fs_data.get("Results", []):
                        for vulnerability in result_item.get("Vulnerabilities", []) or []:
                            findings.append({
                                "tool": "trivy",
                                "file": result_item.get("Target", ""),
                                "line": 0,
                                "severity": vulnerability.get("Severity", "MEDIUM"),
                                "description": f"{vulnerability.get('VulnerabilityID', 'Unknown')}: {vulnerability.get('Title', 'Unknown vulnerability')}",
                                "recommendation": f"Update to {vulnerability.get('FixedVersion', 'a secure version')}"
                            })
                    # Handle config vulnerabilities
                    config_data = trivy_data.get("config", {})
                    if isinstance(config_data, str):
                        config_data = json.loads(config_data)
                    for result_item in config_data.get("Results", []):
                        for misconfiguration in result_item.get("Misconfigurations", []) or []:
                            findings.append({
                                "tool": "trivy",
                                "file": result_item.get("Target", ""),
                                "line": misconfiguration.get("CauseMetadata", {}).get("StartLine", 0),
                                "severity": misconfiguration.get("Severity", "MEDIUM"),
                                "description": f"Config issue: {misconfiguration.get('Title', 'Unknown misconfiguration')}",
                                "recommendation": misconfiguration.get("Resolution", "Review configuration")
                            })
            except Exception as e:
                logger.error(f"Error parsing trivy results: {e}")

        # Parse Semgrep results
        semgrep_file = ARTIFACTS / f"{scan_id}_semgrep.json"
        if semgrep_file.exists():
            try:
                with open(semgrep_file, 'r') as f:
                    semgrep_data = json.load(f)
                    for finding in semgrep_data.get("results", []):
                        findings.append({
                            "tool": "semgrep",
                            "file": finding.get("path", ""),
                            "line": finding.get("start", {}).get("line", 0),
                            "severity": finding.get("extra", {}).get("severity", "MEDIUM"),
                            "description": finding.get("extra", {}).get("message", "Code quality issue detected"),
                            "recommendation": "Review and fix the identified code pattern"
                        })
            except Exception as e:
                logger.error(f"Error parsing semgrep results: {e}")

        # Parse Scorecard results
        scorecard_file = ARTIFACTS / f"{scan_id}_scorecard.json"
        if scorecard_file.exists():
            try:
                with open(scorecard_file, 'r') as f:
                    scorecard_data = json.load(f)
                    checks = scorecard_data.get("checks", [])
                    for check in checks:
                        if check.get("score", 10) < 10:  # If check didn't pass completely
                            findings.append({
                                "tool": "scorecard",
                                "file": "",
                                "line": 0,
                                "severity": "MEDIUM" if check.get("score", 0) > 5 else "HIGH",
                                "description": f"Scorecard check failed: {check.get('name', 'Unknown check')} (score: {check.get('score', 0)}/10)",
                                "recommendation": "Improve repository security practices"
                            })
            except Exception as e:
                logger.error(f"Error parsing scorecard results: {e}")

        # Parse Cosign results
        cosign_file = ARTIFACTS / f"{scan_id}_cosign.json"
        if cosign_file.exists():
            try:
                with open(cosign_file, 'r') as f:
                    cosign_data = json.load(f)
                    if cosign_data.get("verified") is False:
                        findings.append({
                            "tool": "cosign",
                            "file": "",
                            "line": 0,
                            "severity": "HIGH",
                            "description": "Container image signature verification failed",
                            "recommendation": "Verify image signatures before deployment"
                        })
            except Exception as e:
                logger.error(f"Error parsing cosign results: {e}")

        result_data = {
            "scan_id": scan_id,
            "repo_id": repo_id,
            "repo_url": repo_url,
            "findings": findings,
            "timestamp": datetime.now().isoformat(),
            "sbom": None,
            "scanner_results": scanner_results
        }
        (ARTIFACTS / f"{scan_id}.json").write_text(json.dumps(result_data, indent=2))

        # Update history
        history_file = ARTIFACTS / "history.json"
        history = []
        if history_file.exists():
            history = json.loads(history_file.read_text())
        history.append({
            "scan_id": scan_id,
            "repo_id": repo_id,
            "score": max(0, 100 - len(findings)),  # Ensure score doesn't go below 0
            "count": len(findings)
        })
        history_file.write_text(json.dumps(history, indent=2))

    except Exception as e:
        logger.error(f"Scan job failed for scan_id {scan_id}: {str(e)}")
        # Log error and save failure result
        error_result = {
            "scan_id": scan_id,
            "repo_id": repo_id,
            "repo_url": repo_url if 'repo_url' in locals() else "",
            "findings": [{
                "tool": "system",
                "file": "",
                "line": 0,
                "severity": "HIGH",
                "description": f"Scan failed: {str(e)}",
                "recommendation": "Check system logs"
            }],
            "timestamp": datetime.now().isoformat(),
            "sbom": None
        }
        (ARTIFACTS / f"{scan_id}.json").write_text(json.dumps(error_result, indent=2))
