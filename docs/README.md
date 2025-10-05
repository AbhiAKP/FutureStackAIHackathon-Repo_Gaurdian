# Repo Guardian

AI Code Security Analyzer that uses Docker MCP agents and Llama models to scan repositories for security issues, generate risk assessments, and propose auto-fix patches.

## Features

- Upload ZIP repositories or import from GitHub/GitLab URLs
- Run security scans using MCP agent containers (Gitleaks, Trivy, Semgrep, OpenSSF Scorecard, Cosign)
- AI-powered summarization and risk scoring using Llama models
- Auto-fix patch generation and application
- Downloadable reports (JSON, HTML, PDF)
- Export fixed repositories or push changes back to Git providers

## Quick Start

1. Copy `.env.example` to `.env` and configure your API keys
2. Run `make dev` to start the development environment
3. Access the web interface at http://localhost:5173

## Architecture

- **Backend**: FastAPI (Python 3.11+) with Docker MCP integration
- **Frontend**: React + Vite + Tailwind CSS
- **Security Agents**: Docker containers for each scanning tool
- **LLM Integration**: Docker Model Runner for Llama model inference

## Documentation

- [API Documentation](API.md)
- [Demo Guide](DEMO.md)
- [Implementation Plan](IMPLEMENTATION_PLAN.md)
