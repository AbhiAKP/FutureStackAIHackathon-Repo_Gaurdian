# Repo Guardian - 2-Minute Demo Guide

Follow these steps to run a quick demo of Repo Guardian with sample vulnerabilities:

## Prerequisites
- Docker and Docker Compose installed
- Cerebras API key (for Llama model access)
- Basic knowledge of terminal commands

## Step 1: Setup Environment
1. Create `.env` file in project root:
```bash
cp .env.example .env
```
2. Add your Cerebras API key:
```bash
echo "CEREBRAS_API_KEY=your_api_key_here" >> .env
```

## Step 2: Start the Application
```bash
docker compose up --build
```
*This will start all services (backend, frontend, model runner, and security agents)*

## Step 3: Run Sample Scan
1. Open browser to http://localhost:5173
2. On the homepage, click "Import from repository URLs"
3. Paste this sample vulnerable repository:
```
https://github.com/abhishek-ai/vulnerable-node-app.git
```
4. Click "Start Scan" button

## Step 4: Review Results
1. Wait for scan to complete (approx 30-60 seconds)
2. View security score and top risks in the summary
3. Browse findings by category and severity

## Step 5: Generate and Apply Fixes
1. Select 2-3 findings from the list
2. Click "Generate Fix Plan"
3. Review the proposed code changes
4. Click "Apply Fixes" to implement changes

## Step 6: Export Results
1. Navigate to Reports page
2. Download JSON/HTML reports
3. Click "Download Fixed Repository as ZIP" to get the secured code

## Expected Results
- The vulnerable-node-app contains:
  * Hardcoded secrets (detected by Gitleaks)
  * Outdated dependencies with known CVEs (detected by Trivy)
  * Insecure code patterns (detected by Semgrep)
- Llama model should provide:
  * Security score between 40-60
  * Clear explanations of top risks
  * Valid patch suggestions for most findings

## Troubleshooting
- If scans fail: Check docker compose logs (`docker compose logs`)
- If LLM responses are slow: Verify CEREBRAS_API_KEY is valid
- For UI issues: Ensure frontend is running on port 5173

> **Note**: This demo uses a deliberately vulnerable repository for demonstration purposes only. Never use hardcoded secrets or vulnerable dependencies in production code.
