from pydantic import BaseModel
from typing import Optional, List, Dict
from .finding import Finding

class Metrics(BaseModel):
    counts: Dict[str, int]
    severity: Dict[str, int]

class ScanResult(BaseModel):
    scan_id: str
    repo_id: str
    started_at: str
    completed_at: Optional[str] = None
    status: str  # queued|running|complete|error
    findings: List[Finding]
    sbom_path: Optional[str] = None
    metrics: Metrics
