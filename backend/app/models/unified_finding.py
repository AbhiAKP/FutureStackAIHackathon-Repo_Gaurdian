from pydantic import BaseModel
from typing import List, Optional

class UnifiedFinding(BaseModel):
    """
    Unified data model representing a security finding across all agents.
    This model aggregates the fields from individual agent findings
    into a single, consistent schema for downstream processing
    (report generation, UI display, fix application, etc.).
    """
    id: str
    source: str               # Agent name (e.g., gitleaks, trivy)
    category: str             # Category of the finding (e.g., vulnerability, secret)
    severity: str             # info|low|medium|high|critical
    title: str
    description: str
    file_path: str
    line: Optional[int] = None
    cwe: Optional[str] = None
    cve: Optional[str] = None
    package: Optional[str] = None
    version: Optional[str] = None
    recommendation: str
    autofix_available: bool = False
    autofix_diff: Optional[str] = None
    autofix_reason: Optional[str] = None
    links: List[str] = []
    confidence: float = 0.0
