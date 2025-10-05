"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const supertest_1 = __importDefault(require("supertest"));
const axios_1 = __importDefault(require("axios"));
const yaml_1 = __importDefault(require("yaml"));
const index_1 = __importDefault(require("../src/index"));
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
    parse: jest.fn().mockImplementation((content) => yaml_1.default.parse(content))
}));
// Mock axios
jest.mock('axios');
describe('MCP Gateway', () => {
    describe('Health Check', () => {
        it('should return health status', async () => {
            const response = await (0, supertest_1.default)(index_1.default).get('/health');
            expect(response.status).toBe(200);
            expect(response.body).toEqual({
                status: 'ok',
                service: 'mcp-gateway'
            });
        });
    });
    describe('Tool Request Forwarding', () => {
        beforeEach(() => {
            axios_1.default.post.mockResolvedValue({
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
            const response = await (0, supertest_1.default)(index_1.default)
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
            expect(axios_1.default.post).toHaveBeenCalledWith('http://localhost:3000/tools/run-security-analysis', {
                arguments: {
                    repoPath: '/test/repo'
                }
            }, {
                headers: {
                    'Content-Type': 'application/json',
                },
                timeout: 30000,
            });
        });
        it('should return 404 when server is not found', async () => {
            const response = await (0, supertest_1.default)(index_1.default)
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
            axios_1.default.post.mockRejectedValue({
                response: {
                    status: 500,
                    data: { error: 'Internal server error' }
                }
            });
            const response = await (0, supertest_1.default)(index_1.default)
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
            axios_1.default.post.mockResolvedValue({
                data: {
                    message: 'Scan results would be read from /test/output'
                }
            });
        });
        it('should forward resource requests to the correct MCP server', async () => {
            const response = await (0, supertest_1.default)(index_1.default)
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
            expect(axios_1.default.post).toHaveBeenCalledWith('http://localhost:3000/resources/get-scan-results', {
                arguments: {
                    outputDir: '/test/output'
                }
            }, {
                headers: {
                    'Content-Type': 'application/json',
                },
                timeout: 30000,
            });
        });
    });
});
