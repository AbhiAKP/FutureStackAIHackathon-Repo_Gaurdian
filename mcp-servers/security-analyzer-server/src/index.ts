import createServer from '@modelcontextprotocol/sdk';
 
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import Dockerode from 'dockerode';
import axios from 'axios';
import { Request, Response } from 'express';
import * as fs from 'fs';
import * as path from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Initialize Docker client
const docker = new Dockerode();

// Create MCP server
const server = createServer({
  name: 'security-analyzer-mcp-server',
  version: '0.1.0',
  capabilities: {
    tools: {
      available: true,
    },
    resources: {
      available: true,
    },
  },
});

// Tool to run security analysis on a repository
server.tool('run-security-analysis', {
  description: 'Run security analysis on a repository using multiple scanners',
  parameters: {
    type: 'object',
    properties: {
      repoPath: {
        type: 'string',
        description: 'Path to the repository to analyze',
      },
      repoUrl: {
        type: 'string',
        description: 'URL of the repository to analyze',
      },
      imageName: {
        type: 'string',
        description: 'Name of the container image to scan',
      },
      scanId: {
        type: 'string',
        description: 'ID of the scan for output file naming',
      },
      scanners: {
        type: 'array',
        items: {
          type: 'string',
          enum: ['gitleaks', 'trivy', 'semgrep', 'scorecard', 'cosign'],
        },
        description: 'List of scanners to run',
      },
    },
    required: ['repoPath', 'scanId'],
  },
}, async ({ repoPath, repoUrl, imageName, scanId, scanners = ['gitleaks', 'trivy', 'semgrep', 'scorecard', 'cosign'] }: { repoPath: string; repoUrl?: string; imageName?: string; scanId: string; scanners?: string[] }) => {
  const results: Record<string, any> = {};
  
  // Default to all scanners if none specified
  const selectedScanners = scanners.length > 0 ? scanners : ['gitleaks', 'trivy', 'semgrep', 'scorecard', 'cosign'];
  
  for (const scanner of selectedScanners) {
    try {
      // Run scanner in Docker container
      const container = await docker.createContainer({
        Image: `repo-guardian-${scanner}`,
        AttachStdout: true,
        AttachStderr: true,
        HostConfig: {
          Binds: [
            `${repoPath}:/workdir:ro`,
            `${__dirname}/../../../storage/artifacts:/out:rw`
          ],
          AutoRemove: true,
        },
        Env: [
          `WORKDIR=/workdir`,
          repoUrl ? `REPO_URL=${repoUrl}` : '',
          imageName ? `IMAGE=${imageName}` : '',
          `SCAN_ID=${scanId || 'default'}`, // Pass scan ID to scanner containers
          `CERTIFICATE_IDENTITY=${process.env.CERTIFICATE_IDENTITY || 'https://github.com/nginx/nginx'}`,
          `CERTIFICATE_OIDC_ISSUER=${process.env.CERTIFICATE_OIDC_ISSUER || 'https://token.actions.githubusercontent.com'}`
        ].filter(env => env !== '')
      });
      
      // Start container and wait for completion
      await container.start();
      const exitCode = (await container.wait()).StatusCode;
      
      // Get logs (scanner output)
      const logs = await container.logs({
        stdout: true,
        stderr: true,
        timestamps: false
      });
      
      // Store results
      results[scanner] = {
        success: exitCode === 0,
        output: logs.toString(),
        exitCode
      };
      
      // Remove container
      await container.remove();
      
    } catch (error: any) {
      results[scanner] = {
        success: false,
        error: error.message,
        exitCode: -1
      };
    }
  }
  
  return {
    results
  };
});

// Resource to get security scan results
server.resource('get-scan-results', {
  description: 'Get security scan results from output directory',
  parameters: {
    type: 'object',
    properties: {
      outputDir: {
        type: 'string',
        description: 'Directory containing scan results',
      },
    },
    required: ['outputDir'],
  },
}, async ({ outputDir }: { outputDir: string }) => {
  // This would read and return scan results from the specified directory
  return {
    message: `Scan results would be read from ${outputDir}`
  };
});

// Tool to generate security summary from findings
server.tool('generate-security-summary', {
  description: 'Generate a security summary from a list of findings with risk scoring',
  parameters: {
    type: 'object',
    properties: {
      findings: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            tool: { type: 'string' },
            file: { type: 'string' },
            line: { type: 'number' },
            severity: { type: 'string' },
            description: { type: 'string' },
            recommendation: { type: 'string' }
          },
          required: ['tool', 'severity', 'description', 'recommendation']
        },
        description: 'List of security findings to summarize',
      },
      modelId: {
        type: 'string',
        description: 'LLM model ID to use for summarization',
        default: 'llama-3.3-70b'
      }
    },
    required: ['findings'],
  },
}, async ({ findings, modelId = 'llama-3.3-70b' }: { findings: any[]; modelId?: string }) => {
  // Create prompt for summarization
  let findingsText = "";
  for (const finding of findings) {
    findingsText += `- ${finding.severity} severity issue in ${finding.file || 'unknown file'}: ${finding.description}\n`;
  }
  
  const prompt = `Analyze these security findings and provide a comprehensive summary:
${findingsText}

Provide the following in your response:
1. A security score from 0-100 based on the severity and quantity of findings (100 is perfect security)
2. The top 3 risks with their severity, description, file, and line
3. A narrative summary of the overall security posture and recommended actions

Also determine if the repository is safe for deployment based on the findings.
Return your response as a JSON object with the following structure:
{
  "security_score": 0,
  "top_risks": [
    {"severity": "", "description": "", "file": "", "line": 0}
  ],
  "narrative": "",
  "deployment_safe": false
}`;

  try {
    // Call model runner service
    const response = await axios.post(
      'http://model-runner:8080/chat/completions',
      {
        messages: [
          {
            role: 'system',
            content: 'You are a security expert. Output only valid JSON in the specified format.'
          },
          {
            role: 'user',
            content: prompt
          }
        ],
        model: modelId,
        temperature: 0.1,
        max_tokens: 2048
      },
      {
        headers: {
          'Content-Type': 'application/json'
        },
        timeout: 30000
      }
    );

    // Extract the content from the response
    const content = response.data.choices[0].message.content;
    
    // Try to parse the JSON response
    try {
      // Extract JSON part from response (might have narrative before/after JSON)
      const jsonMatch = content.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        const summary = JSON.parse(jsonMatch[0]);
        return summary;
      } else {
        throw new Error("No JSON found in response");
      }
    } catch (parseError: any) {
      // If parsing fails, return a structured error response
      return {
        security_score: 50,
        top_risks: [],
        narrative: `Error parsing LLM response: ${parseError.message || parseError}. Raw response: ${content}`,
        deployment_safe: false,
        error: true
      };
    }
  } catch (error: any) {
    return {
      security_score: 50,
      top_risks: [],
      narrative: `Error calling LLM: ${error.message}`,
      deployment_safe: false,
      error: true
    };
  }
});

// Add health check endpoint
server.get('/health', (_req: Request, res: Response) => {
  res.json({ status: 'ok', service: 'security-analyzer-mcp-server' });
});

// Start the server
server.listen(3000, '0.0.0.0').then(() => {
  console.log('Security Analyzer MCP Server listening on port 3000');
});

// Export server for testing
export default server;
