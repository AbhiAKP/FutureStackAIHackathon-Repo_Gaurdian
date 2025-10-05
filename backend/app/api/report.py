
from fastapi import APIRouter, HTTPException
from fastapi.responses import Response, JSONResponse
from fastapi.responses import HTMLResponse
from pathlib import Path
import os, json
from jinja2 import Environment, FileSystemLoader
from weasyprint import HTML as WeasyHTML
from ..llm.client import summarize_findings

router = APIRouter(prefix="/api/report", tags=["report"])

ARTIFACTS = Path(os.getenv("ARTIFACTS_DIR", "storage/artifacts"))
TEMPLATES = Path(__file__).parent.parent / "templates"

env = Environment(loader=FileSystemLoader(str(TEMPLATES)))

@router.get("/{scan_id}", response_class=HTMLResponse)
async def render_report(scan_id: str):
    f = ARTIFACTS / f"{scan_id}.json"
    if not f.exists():
        raise HTTPException(status_code=404, detail="Scan not found")
    data = json.loads(f.read_text())
    findings = data.get("findings", [])
    sbom = data.get("sbom", None)
    summary = summarize_findings(findings)
    tmpl = env.get_template("report.html")
    return tmpl.render(summary=summary, findings=findings, sbom=sbom)

@router.get("/{scan_id}/pdf", response_class=Response)
async def render_report_pdf(scan_id: str):
    """Generate PDF version of the security report."""
    html_content = await render_report(scan_id)
    pdf = WeasyHTML(string=html_content).write_pdf()
    return Response(content=pdf, media_type="application/pdf", headers={
        "Content-Disposition": f"attachment; filename=report_{scan_id}.pdf"
    })

@router.get("/{scan_id}/json", response_class=JSONResponse)
async def get_report_json(scan_id: str):
    """Return raw JSON data for the security report."""
    f = ARTIFACTS / f"{scan_id}.json"
    if not f.exists():
        raise HTTPException(status_code=404, detail="Scan not found")
    
    data = json.loads(f.read_text())
    findings = data.get("findings", [])
    summary = summarize_findings(findings)
    
    return {
        "scan_id": scan_id,
        "summary": summary,
        "findings": findings,
        "timestamp": data.get("timestamp", ""),
        "repo_url": data.get("repo_url", "")
    }
