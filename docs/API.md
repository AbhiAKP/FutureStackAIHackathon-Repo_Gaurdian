# Repo Guardian API Documentation

## Backend API Endpoints (FastAPI)

### Repository Management
- `POST /api/repos/upload` - Upload ZIP repository
- `POST /api/repos/import` - Import repositories from URLs
- `GET /api/repos/{repo_id}/status` - Get repository status

### Security Scanning
- `POST /api/scan` - Start security scan
- `GET /api/scan/{scan_id}/status` - Get scan status
- `GET /api/scan/{scan_id}/results` - Get scan results
- `GET /api/scan/{scan_id}/report.html` - Download HTML report
- `GET /api/scan/{scan_id}/report.json` - Download JSON report
- `GET /api/scan/{scan_id}/report.pdf` - Download PDF report

### Auto-Fix Operations
- `POST /api/fix/plan` - Generate fix plan for selected findings
- `POST /api/fix/apply` - Apply fix plan to repository
- `GET /api/fix/{plan_id}/diff.zip` - Download fix patches as ZIP

### Export & Push
- `POST /api/export/zip` - Export repository as ZIP
- `POST /api/push` - Push changes to remote repository

## MCP Gateway Integration
- Agent container orchestration via Docker MCP Gateway
- Standardized communication protocols for security tools

## LLM Integration
- Docker Model Runner endpoints for Llama model inference
- Summarization and patch generation via MCP-compatible LLM tools

## Data Models
- Unified Finding schema
- ScanResult aggregation
- LLM Summary format
