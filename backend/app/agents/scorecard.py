import requests
from pathlib import Path

def run(repo_path: str):
    """Run scorecard security scan by calling the scorecard service directly."""
    try:
        response = requests.post(
            "http://scorecard:8080/scorecard",
            json={"repo": repo_path},
            timeout=300
        )
        response.raise_for_status()
        result = response.json()
        
        # Extract findings from result
        findings = []
        if result.get("success"):
            findings.append({
                "tool": "scorecard",
                "file": "",
                "line": 0,
                "severity": "LOW",
                "description": "Scorecard scan completed successfully",
                "recommendation": "Review scan results for project health"
            })
        else:
            findings.append({
                "tool": "scorecard",
                "file": "",
                "line": 0,
                "severity": "INFO",
                "description": f"Scorecard scan failed: {result.get('error', 'Unknown error')}",
                "recommendation": "Check scanner configuration"
            })
        
        return findings
        
    except Exception as e:
        return [{
            "tool": "scorecard",
            "file": "",
            "line": 0,
            "severity": "INFO",
            "description": f"Scorecard scan failed: {str(e)}",
            "recommendation": "Check system logs"
        }]
