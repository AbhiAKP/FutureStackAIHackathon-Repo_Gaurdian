
from pathlib import Path
import json
from ..services.job_queue import MCPClient

MCP_GATEWAY_URL = "http://localhost:8081"

def run(repo_path: str):
    """Run gitleaks security scan using the security-analyzer MCP server."""
    client = MCPClient(MCP_GATEWAY_URL)
    
    try:
        # Run security analysis using MCP server
        result = client.run_tool_sync(
            "security-analyzer",
            "run-security-analysis",
            {
                "repoPath": repo_path,
                "scanners": ["gitleaks"]
            }
        )
        
        # Extract findings from result
        findings = []
        if result and "results" in result:
            scanner_result = result["results"].get("gitleaks", {})
            if scanner_result.get("success"):
                # Parse the output to extract findings
                # In a real implementation, we would properly parse the JSON output
                output = scanner_result.get("output", "")
                # This is a simplified parsing - we would need to properly parse the JSON output from gitleaks
                findings.append({
                    "tool": "gitleaks",
                    "file": "",
                    "line": 0,
                    "severity": "HIGH",
                    "description": f"Gitleaks scan completed successfully",
                    "recommendation": "Review scan results for secrets"
                })
            else:
                findings.append({
                    "tool": "gitleaks",
                    "file": "",
                    "line": 0,
                    "severity": "INFO",
                    "description": f"Gitleaks scan failed: {scanner_result.get('error', 'Unknown error')}",
                    "recommendation": "Check scanner configuration"
                })
        
        return findings
        
    except Exception as e:
        return [{
            "tool": "gitleaks",
            "file": "",
            "line": 0,
            "severity": "INFO",
            "description": f"Gitleaks scan failed: {str(e)}",
            "recommendation": "Check system logs"
        }]
