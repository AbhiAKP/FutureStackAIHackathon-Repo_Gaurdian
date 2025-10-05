from pydantic import BaseModel
from typing import Optional, List, Dict

class Autofix(BaseModel):
    available: bool
    diff: Optional[str] = None
    reason: Optional[str] = None

class Finding(BaseModel):
    id: str
    source: str
    category: str
    severity: str  # info|low|medium|high|critical
    rule_id: Optional[str] = None
    title: str
    description: str
    file: str
    line: Optional[int] = None
    cwe: Optional[str] = None
    cve: Optional[str] = None
    package: Optional[str] = None
    version: Optional[str] = None
    recommendation: str
    autofix: Autofix
    links: List[str]
    confidence: float
