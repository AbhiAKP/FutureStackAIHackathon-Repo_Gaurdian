import request from 'supertest';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import Dockerode from 'dockerode';
import express from 'express';

// Mock Dockerode
jest.mock('dockerode');
const MockDockerode = Dockerode as jest.MockedClass<typeof Dockerode>;

// Mock the container creation and execution
const mockContainer = {
  start: jest.fn().mockResolvedValue(undefined),
  wait: jest.fn().mockResolvedValue({ StatusCode: 0 }),
  logs: jest.fn().mockResolvedValue('mock logs'),
  remove: jest.fn().mockResolvedValue(undefined)
};

const mockCreateContainer = jest.fn().mockResolvedValue(mockContainer);
MockDockerode.prototype.createContainer = mockCreateContainer;

describe('Security Analyzer MCP Server', () => {
  let requestApp: any;

  beforeAll(async () => {
    // Dynamically import the server to ensure mocks are in place
    const serverModule = await import('../src/index');
    // Use supertest with the server instance directly
    requestApp = request(serverModule.default);
  });

  describe('Health Check', () => {
    it('should return health status', async () => {
      const response = await requestApp.get('/health');
      expect(response.status).toBe(200);
      expect(response.body).toEqual({
        status: 'ok',
        service: 'security-analyzer-mcp-server'
      });
    });
  });

  describe('Tool: run-security-analysis', () => {
    it('should run security analysis with default scanners', async () => {
      const response = await requestApp
        .post('/tools/run-security-analysis')
        .send({
          arguments: {
            repoPath: '/test/repo'
          }
        });

      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty('results');
      expect(mockCreateContainer).toHaveBeenCalled();
    });

    it('should run security analysis with specified scanners', async () => {
      const response = await requestApp
        .post('/tools/run-security-analysis')
        .send({
          arguments: {
            repoPath: '/test/repo',
            scanners: ['gitleaks', 'trivy']
          }
        });

      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty('results');
      expect(mockCreateContainer).toHaveBeenCalled();
    });

    it('should handle scanner errors gracefully', async () => {
      // Mock container to throw an error
      mockCreateContainer.mockRejectedValue(new Error('Container creation failed'));

      const response = await requestApp
        .post('/tools/run-security-analysis')
        .send({
          arguments: {
            repoPath: '/test/repo'
          }
        });

      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty('results');
      // Results should contain error information for each scanner
    });
  });

  describe('Resource: get-scan-results', () => {
    it('should get scan results from output directory', async () => {
      const response = await requestApp
        .post('/resources/get-scan-results')
        .send({
          arguments: {
            outputDir: '/test/output'
          }
        });

      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty('message');
      expect(response.body.message).toContain('/test/output');
    });
  });
});
