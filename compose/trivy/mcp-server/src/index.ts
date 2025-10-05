import { createServer } from '@modelcontextprotocol/sdk/server/fastify.js';
import { fileURLToPath } from 'url';
import { dirname } from 'path';
import Dockerode from 'dockerode';
import * as fs from 'fs';
import * as path from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Initialize Docker client
const docker = new Dockerode();

// Create MCP server
const server = createServer({
  name: 'trivy-scanner-mcp-server',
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

// Tool to run Trivy scan
server.tool('run-scan', {
  description: 'Run Trivy vulnerability scanning on a repository',
  parameters: {
    type: 'object',
    properties: {
      repoPath: {
        type: 'string',
        description: 'Path to the repository to scan',
      },
      scanId: {
        type: 'string',
        description: 'ID of the scan for output file naming',
      },
      repoUrl: {
        type: 'string',
        description: 'URL of the repository to scan',
      },
    },
    required: ['repoPath', 'scanId'],
  },
}, async ({ repoPath, scanId, repoUrl }: { repoPath: string; scanId: string; repoUrl?: string }) => {
  try {
    // Run Trivy scanner in Docker container
    const container = await docker.createContainer({
      Image: 'repo-guardian-trivy',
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
        `SCAN_ID=${scanId}`,
        repoUrl ? `REPO_URL=${repoUrl}` : ''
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
    
    return {
      success: exitCode === 0,
      output: logs.toString(),
      exitCode
    };
  } catch (error: any) {
    return {
      success: false,
      error: error.message,
      exitCode: -1
    };
  }
});

// Resource to get Trivy scan results
server.resource('get-results', {
  description: 'Get Trivy scan results',
  parameters: {
    type: 'object',
    properties: {
      scanId: {
        type: 'string',
        description: 'ID of the scan to retrieve results for',
      },
    },
    required: ['scanId'],
  },
}, async ({ scanId }: { scanId: string }) => {
  const artifactsPath = path.join(__dirname, '../../../storage/artifacts');
  const resultsFile = path.join(artifactsPath, `${scanId}_trivy.json`);
  
  if (fs.existsSync(resultsFile)) {
    const results = JSON.parse(fs.readFileSync(resultsFile, 'utf8'));
    return results;
  }
  
  return {
    message: `No results found for scan ${scanId}`
  };
});

// Health check endpoint
server.get('/health', (_req, res) => {
  res.json({ status: 'ok', service: 'trivy-scanner-mcp-server' });
});

// Start the server
server.listen(8080, '0.0.0.0').then(() => {
  console.log('Trivy Scanner MCP Server listening on port 8080');
});

export default server;
