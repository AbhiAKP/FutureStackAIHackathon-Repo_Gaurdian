from pathlib import Path
import json
from ..services.job_queue import MCPClient

MCP_GATEWAY_URL = "http://localhost:8081"

def run(repo_path: str):
    """Run trivy security scan using the security-analyzer MCP server."""
    client = MCPClient(MCP_GATEWAY_URL)
    
    try:
        # Run security analysis using MCP server
        result = client.run_tool_sync(
            "security-analyzer",
            "run-security-analysis",
            {
                "repoPath": repo_path,
                "scanners": ["trivy"]
            }
        )
        
        # Extract findings from result
        findings = []
        if result and "results" in result:
            scanner_result = result["results"].get("trivy", {})
            if scanner_result.get("success"):
                # Parse the output to extract findings
                # In a real implementation, we would properly parse the JSON output
                output = scanner_result.get("output", "")
                # This is a simplified parsing - we would need to properly parse the JSON output from trivy
                findings.append({
                    "tool": "trivy",
                    "file": "",
                    "line": 0,
                    "severity": "MEDIUM",
                    "description": f"Trivy scan completed successfully",
                    "recommendation": "Review scan results for vulnerabilities"
                })
            else:
                findings.append({
                    "tool": "trivy",
                    "file": "",
                    "line": 0,
                    "severity": "INFO",
                    "description": f"Trivy scan failed: {scanner_result.get('error', 'Unknown error')}",
                    "recommendation": "Check scanner configuration"
                })
        
        return findings
        
    except Exception as e:
        return [{
            "tool": "trivy",
            "file": "",
            "line": 0,
            "severity": "INFO",
            "description": f"Trivy scan failed: {str(e)}",
            "recommendation": "Check system logs"
        }]
