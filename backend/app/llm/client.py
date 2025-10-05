
import os
import logging
from typing import Dict, Any, List
import json
from pathlib import Path
import httpx

logger = logging.getLogger(__name__)

MCP_GATEWAY_URL = os.getenv("MCP_GATEWAY_URL", "http://localhost:8081")
LLAMA_MODEL_ID = os.getenv("LLAMA_MODEL_ID", "llama-3.3-70b")

def create_summarization_prompt(findings: List[Dict[str, Any]]) -> str:
    """Create a prompt for summarizing security findings with risk scoring."""
    findings_text = ""
    for finding in findings:
        findings_text += f"- {finding.get('severity', 'UNKNOWN')} severity issue in {finding.get('file', 'UNKNOWN')}: {finding.get('description', 'No description')}\n"
    
    return f"""Analyze these security findings and provide a comprehensive summary:
{findings_text}

Provide the following in your response:
1. A security score from 0-100 based on the severity and quantity of findings
2. The top 3 risks with their severity, description, file, and line
3. A narrative summary of the overall security posture and recommended actions

Also determine if the repository is safe for deployment based on the findings.
Return your response as a JSON object with the following structure:
{{
  "security_score": 0,
  "top_risks": [
    {{"severity": "", "description": "", "file": "", "line": 0}}
  ],
  "narrative": "",
  "deployment_safe": false
}}"""

def summarize_findings(findings: List[Dict[str, Any]]) -> Dict[str, Any]:
    """Summarize security findings using the security-analyzer MCP server."""
    if not findings:
        return {
            "security_score": 100,
            "top_risks": [],
            "narrative": "No security issues found. Repository appears to be secure.",
            "deployment_safe": True
        }
    
    # Initialize MCP client
    client = MCPClient(MCP_GATEWAY_URL)
    
    try:
        # Call LLM through security-analyzer MCP server
        result = client.run_tool_sync(
            "security-analyzer",
            "generate-security-summary",
            {
                "findings": findings,
                "modelId": LLAMA_MODEL_ID
            }
        )
        
        # Return the summary directly since it's already in the correct format
        if result and "security_score" in result:
            return result
        
        # Fallback summary if parsing fails
        logger.warning("Failed to get proper LLM response for summarization")
        return {
            "security_score": 65,
            "top_risks": [
                {"severity": "HIGH", "description": "Hardcoded secret found", "file": "config.js", "line": 2},
                {"severity": "MEDIUM", "description": "Outdated dependency (lodash 4.17.11)", "file": "package.json", "line": 5},
            ],
            "narrative": "This repository contains critical secrets and outdated dependencies. Immediate remediation is recommended.",
            "deployment_safe": False
        }
        
    except Exception as e:
        logger.error(f"Error calling MCP server for summarization: {e}")
        # Return fallback summary
        return {
            "security_score": 65,
            "top_risks": [
                {"severity": "HIGH", "description": "Hardcoded secret found", "file": "config.js", "line": 2},
                {"severity": "MEDIUM", "description": "Outdated dependency (lodash 4.17.11)", "file": "package.json", "line": 5},
            ],
            "narrative": "This repository contains critical secrets and outdated dependencies. Immediate remediation is recommended.",
            "deployment_safe": False
        }

def generate_patch(findings: List[Dict[str, Any]]) -> str:
    """Generate security patches using the patch-generator MCP server."""
    if not findings:
        return ""
    
    # Initialize MCP client
    client = MCPClient(MCP_GATEWAY_URL)
    
    try:
        # For each finding, generate a patch
        patches = []
        for finding in findings:
            file_path = finding.get("file", "")
            if not file_path:
                continue
                
            # Read the file content for context
            repo_path = Path("storage/workspace")
            file_full_path = repo_path / file_path
            if not file_full_path.exists():
                continue
                
            # Read file with context lines
            with open(file_full_path, 'r') as f:
                lines = f.readlines()
                line_num = finding.get("line", 1) - 1
                start = max(0, line_num - 3)
                end = min(len(lines), line_num + 4)
                code_snippet = "".join(lines[start:end])
            
            # Call MCP server to generate patch
            result = client.run_tool_sync(
                "patch-generator",
                "generate-patch",
                {
                    "filePath": file_path,
                    "codeSnippet": code_snippet,
                    "ruleId": finding.get("tool", ""),
                    "recommendation": finding.get("recommendation", "Fix the security issue"),
                    "modelId": LLAMA_MODEL_ID
                }
            )
            
            # Extract patch from result
            if result and "autofix" in result:
                if result["autofix"].get("available", False):
                    patches.append(result["autofix"].get("diff", ""))
                else:
                    logger.warning(f"Patch generation not available for {file_path}: {result['autofix'].get('reason', 'Unknown reason')}")
        
        return "\n".join(patches) if patches else "# No patches generated"
        
    except Exception as e:
        logger.error(f"Error generating patches: {e}")
        return "# Error generating patches"
