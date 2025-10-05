import json
import logging
from typing import Dict, Any, List
from pathlib import Path
from datetime import datetime

logger = logging.getLogger(__name__)

def aggregate_scan_results(scan_id: str, artifacts_dir: str = "storage/artifacts") -> Dict[str, Any]:
    """
    Aggregate scan results from all scanner tools into a unified schema.
    
    Args:
        scan_id: The ID of the scan to aggregate results for
        artifacts_dir: The directory where scanner outputs are stored
        
    Returns:
        Dict containing aggregated findings and metadata
    """
    artifacts_path = Path(artifacts_dir) / scan_id
    scan_file = artifacts_path / f"{scan_id}.json"
    
    # Initialize aggregated result structure
    aggregated_result = {
        "scan_id": scan_id,
        "findings": [],
        "metadata": {
            "aggregation_timestamp": datetime.now().isoformat(),
            "tools_executed": [],
            "total_findings": 0
        }
    }
    
    # Collect findings from all scanner outputs
    findings = []
    tools_executed = []
    
    # Gitleaks findings
    gitleaks_file = artifacts_path / f"{scan_id}_gitleaks.json"
    if gitleaks_file.exists():
        try:
            with open(gitleaks_file, 'r') as f:
                gitleaks_data = json.load(f)
                for finding in gitleaks_data.get("findings", []):
                    findings.append({
                        "tool": "gitleaks",
                        "scanner": "gitleaks-scanner",
                        "file": finding.get("file", ""),
                        "line": finding.get("startLine", 0),
                        "severity": "HIGH",
                        "description": finding.get("description", "Potential secret leak detected"),
                        "recommendation": "Remove or secure the sensitive information"
                    })
                tools_executed.append("gitleaks")
        except Exception as e:
            logger.error(f"Error aggregating gitleaks results: {e}")
    
    # Trivy findings
    trivy_file = artifacts_path / f"{scan_id}_trivy.json"
    if trivy_file.exists():
        try:
            with open(trivy_file, 'r') as f:
                trivy_data = json.load(f)
                for result_item in trivy_data.get("Results", []):
                    for vulnerability in result_item.get("Vulnerabilities", []) or []:
                        findings.append({
                            "tool": "trivy",
                            "scanner": "trivy-scanner",
                            "file": result_item.get("Target", ""),
                            "line": 0,
                            "severity": vulnerability.get("Severity", "MEDIUM"),
                            "description": f"{vulnerability.get('VulnerabilityID', 'Unknown')}: {vulnerability.get('Title', 'Unknown vulnerability')}",
                            "recommendation": f"Update to {vulnerability.get('FixedVersion', 'a secure version')}"
                        })
                tools_executed.append("trivy")
        except Exception as e:
            logger.error(f"Error aggregating trivy results: {e}")
    
    # Semgrep findings
    semgrep_file = artifacts_path / f"{scan_id}_semgrep.json"
    if semgrep_file.exists():
        try:
            with open(semgrep_file, 'r') as f:
                semgrep_data = json.load(f)
                for finding in semgrep_data.get("results", []):
                    findings.append({
                        "tool": "semgrep",
                        "scanner": "semgrep-scanner",
                        "file": finding.get("path", ""),
                        "line": finding.get("start", {}).get("line", 0),
                        "severity": finding.get("extra", {}).get("severity", "MEDIUM"),
                        "description": finding.get("extra", {}).get("message", "Code quality issue detected"),
                        "recommendation": "Review and fix the identified code pattern"
                    })
                tools_executed.append("semgrep")
        except Exception as e:
            logger.error(f"Error aggregating semgrep results: {e}")
    
    # Scorecard findings
    scorecard_file = artifacts_path / f"{scan_id}_scorecard.json"
    if scorecard_file.exists():
        try:
            with open(scorecard_file, 'r') as f:
                scorecard_data = json.load(f)
                checks = scorecard_data.get("checks", [])
                for check in checks:
                    if check.get("pass") is False:
                        findings.append({
                            "tool": "scorecard",
                            "scanner": "scorecard-scanner",
                            "file": "",
                            "line": 0,
                            "severity": "MEDIUM",
                            "description": f"Scorecard check failed: {check.get('name', 'Unknown check')}",
                            "recommendation": "Improve repository security practices"
                        })
                tools_executed.append("scorecard")
        except Exception as e:
            logger.error(f"Error aggregating scorecard results: {e}")
    
    # Cosign findings
    cosign_file = artifacts_path / f"{scan_id}_cosign.json"
    if cosign_file.exists():
        try:
            with open(cosign_file, 'r') as f:
                cosign_data = json.load(f)
                # Cosign verification results
                if cosign_data.get("verified") is False:
                    findings.append({
                        "tool": "cosign",
                        "scanner": "cosign-scanner",
                        "file": "",
                        "line": 0,
                        "severity": "HIGH",
                        "description": "Container image signature verification failed",
                        "recommendation": "Verify image signatures before deployment"
                    })
                tools_executed.append("cosign")
        except Exception as e:
            logger.error(f"Error aggregating cosign results: {e}")
    
    # Update aggregated result
    aggregated_result["findings"] = findings
    aggregated_result["metadata"]["tools_executed"] = tools_executed
    aggregated_result["metadata"]["total_findings"] = len(findings)
    
    # Save aggregated result
    try:
        with open(scan_file, 'w') as f:
            json.dump(aggregated_result, f, indent=2)
    except Exception as e:
        logger.error(f"Error saving aggregated results: {e}")
    
    return aggregated_result

def get_unified_finding_schema() -> Dict[str, Any]:
    """
    Return the unified schema for security findings.
    
    Returns:
        Dict representing the unified finding schema
    """
    return {
        "tool": "string",
        "file": "string",
        "line": "integer",
        "severity": "string",
        "description": "string",
        "recommendation": "string"
    }
