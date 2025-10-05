
from . import gitleaks, trivy, semgrep, scorecard, cosign

def run_all(repo_path: str) -> list:
    """
    Run all security scanners and aggregate their findings.
    
    This function coordinates the execution of all individual security agents
    and combines their results into a unified findings list.
    """
    results = []
    for agent in [gitleaks, trivy, semgrep, scorecard, cosign]:
        try:
            findings = agent.run(repo_path)
            results.extend(findings)
        except Exception as e:
            results.append({
                "tool": agent.__name__,
                "severity": "INFO",
                "description": f"Agent failed: {str(e)}",
                "file": "",
                "line": 0,
                "recommendation": "Check logs"
            })
    return results
