import request from 'supertest';
import axios from 'axios';
import fs from 'fs';
import yaml from 'yaml';
import app from '../src/index';

// Mock fs.readFileSync
jest.mock('fs', () => ({
  readFileSync: jest.fn().mockReturnValue(`
api:
  port: 3000
servers:
  - id: security-analyzer-server
    endpoints:
      - protocol: mcp
        url: http://localhost:3000
  `)
}));

// Mock yaml.parse
jest.mock('yaml', () => ({
  parse: jest.fn().mockImplementation((content) => yaml.parse(content))
}));

// Mock axios
jest.mock('axios');

describe('MCP Gateway', () => {
  describe('Health Check', () => {
    it('should return health status', async () => {
      const response = await request(app).get('/health');
      expect(response.status).toBe(200);
      expect(response.body).toEqual({
        status: 'ok',
        service: 'mcp-gateway'
      });
    });
  });

  describe('Tool Request Forwarding', () => {
    beforeEach(() => {
      (axios.post as jest.Mock).mockResolvedValue({
        data: {
          results: {
            gitleaks: {
              success: true,
              output: 'mock output',
              exitCode: 0
            }
          }
        }
      });
    });

    it('should forward tool requests to the correct MCP server', async () => {
      const response = await request(app)
        .post('/tools/security-analyzer-server/run-security-analysis')
        .send({
          arguments: {
            repoPath: '/test/repo'
          }
        });

      expect(response.status).toBe(200);
      expect(response.body).toEqual({
        results: {
          gitleaks: {
            success: true,
            output: 'mock output',
            exitCode: 0
          }
        }
      });
      expect(axios.post).toHaveBeenCalledWith(
        'http://localhost:3000/tools/run-security-analysis',
        {
          arguments: {
            repoPath: '/test/repo'
          }
        },
        {
          headers: {
            'Content-Type': 'application/json',
          },
          timeout: 30000,
        }
      );
    });

    it('should return 404 when server is not found', async () => {
      const response = await request(app)
        .post('/tools/unknown-server/run-security-analysis')
        .send({
          arguments: {
            repoPath: '/test/repo'
          }
        });

      expect(response.status).toBe(404);
      expect(response.body).toEqual({
        error: 'Server unknown-server not found'
      });
    });

    it('should handle MCP server errors', async () => {
      (axios.post as jest.Mock).mockRejectedValue({
        response: {
          status: 500,
          data: { error: 'Internal server error' }
        }
      });

      const response = await request(app)
        .post('/tools/security-analyzer-server/run-security-analysis')
        .send({
          arguments: {
            repoPath: '/test/repo'
          }
        });

      expect(response.status).toBe(500);
      expect(response.body).toEqual({ error: 'Internal server error' });
    });
  });

  describe('Resource Request Forwarding', () => {
    beforeEach(() => {
      (axios.post as jest.Mock).mockResolvedValue({
        data: {
          message: 'Scan results would be read from /test/output'
        }
      });
    });

    it('should forward resource requests to the correct MCP server', async () => {
      const response = await request(app)
        .post('/resources/security-analyzer-server/get-scan-results')
        .send({
          arguments: {
            outputDir: '/test/output'
          }
        });

      expect(response.status).toBe(200);
      expect(response.body).toEqual({
        message: 'Scan results would be read from /test/output'
      });
      expect(axios.post).toHaveBeenCalledWith(
        'http://localhost:3000/resources/get-scan-results',
        {
          arguments: {
            outputDir: '/test/output'
          }
        },
        {
          headers: {
            'Content-Type': 'application/json',
          },
          timeout: 30000,
        }
      );
    });
  });
});
