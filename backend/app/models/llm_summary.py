from pydantic import BaseModel, Field
from typing import List, Optional
from uuid import UUID

class TopRisk(BaseModel):
    """
    Top risk identified by LLM analysis.
    """
    title: str = Field(..., description="Title of the risk")
    severity: str = Field(..., description="Severity level: high|medium|low")
    reason: str = Field(..., description="Reason for identifying this as a top risk")
    action: str = Field(..., description="Recommended action to mitigate")

class LLMAnalysis(BaseModel):
    """
    LLM-generated analysis and summary of security findings.
    """
    scan_id: UUID
    security_score: int = Field(
        ..., 
        ge=0, 
        le=100, 
        description="Overall security score from 0-100"
    )
    top_risks: List[TopRisk] = Field(
        ..., 
        min_items=3, 
        max_items=5,
        description="Top 3-5 risks identified"
    )
    deployment_safe: bool = Field(
        ..., 
        description="Whether the code is safe to deploy"
    )
    narrative: str = Field(
        ..., 
        description="2-4 paragraph executive summary"
    )
