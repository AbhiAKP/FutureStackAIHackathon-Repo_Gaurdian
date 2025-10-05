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
  name: 'gitleaks-scanner-mcp-server',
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

// Tool to run Gitleaks scan
server.tool('run-scan', {
  description: 'Run Gitleaks secret scanning on a repository',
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
    },
    required: ['repoPath', 'scanId'],
  },
}, async ({ repoPath, scanId }: { repoPath: string; scanId: string }) => {
  try {
    // Run Gitleaks scanner in Docker container
    const container = await docker.createContainer({
      Image: 'repo-guardian-gitleaks',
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
        `SCAN_ID=${scanId}`
      ]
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

// Resource to get Gitleaks scan results
server.resource('get-results', {
  description: 'Get Gitleaks scan results',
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
  const resultsFile = path.join(artifactsPath, `${scanId}_gitleaks.json`);
  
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
  res.json({ status: 'ok', service: 'gitleaks-scanner-mcp-server' });
});

// Start the server
server.listen(8080, '0.0.0.0').then(() => {
  console.log('Gitleaks Scanner MCP Server listening on port 8080');
});

export default server;
