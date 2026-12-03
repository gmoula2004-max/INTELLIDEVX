"""
Pydantic Schemas for Phase 5 Requirement Traceability Matrix (RTM)
and Cross-Artifact Semantic Validation Engine.
"""

from datetime import datetime
from typing import Any, Dict, List, Optional
from uuid import UUID
from pydantic import BaseModel, ConfigDict, Field


class TraceLinkBase(BaseModel):
    source_artifact_type: str = Field(..., description="Type of source artifact (e.g., requirement)")
    source_artifact_id: str = Field(..., description="Identifier of source artifact")
    source_artifact_name: Optional[str] = Field(None, description="Descriptive name or summary of source")
    target_artifact_type: str = Field(..., description="Type of target artifact (architecture, database, api, etc.)")
    target_artifact_id: str = Field(..., description="Identifier of target artifact")
    target_artifact_name: Optional[str] = Field(None, description="Descriptive name of target artifact")
    relationship_type: str = Field(..., description="implements | persists | exposes | secures | verifies | schedules | documents")
    similarity_score: float = Field(0.0, ge=0.0, le=1.0, description="Calculated semantic similarity score")
    evidence: Optional[str] = Field(None, description="Detailed semantic alignment rationale")
    validation_status: str = Field("VALID", description="VALID | WARNING | ERROR | ORPHAN")


class TraceLinkResponse(TraceLinkBase):
    id: UUID
    project_id: UUID
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)


class TraceabilitySummary(BaseModel):
    total_requirements: int
    mapped_requirements: int
    orphan_requirements: int
    requirement_traceability_coverage: float = Field(..., description="Percentage of requirements mapped to implementation artifacts")
    status_counts: Dict[str, int] = Field(default_factory=dict)
    artifact_counts: Dict[str, int] = Field(default_factory=dict)
    orphan_apis_count: int = 0
    orphan_tables_count: int = 0
    orphan_test_cases_count: int = 0


class TraceabilityMatrixResponse(BaseModel):
    project_id: UUID
    summary: TraceabilitySummary
    links: List[TraceLinkResponse]
    orphan_requirements: List[Dict[str, Any]] = Field(default_factory=list)
    orphan_apis: List[Dict[str, Any]] = Field(default_factory=list)
    orphan_tables: List[Dict[str, Any]] = Field(default_factory=list)
    orphan_test_cases: List[Dict[str, Any]] = Field(default_factory=list)


class BidirectionalTraceResponse(BaseModel):
    project_id: UUID
    artifact_type: str
    artifact_id: str
    forward_links: List[TraceLinkResponse] = Field(default_factory=list)
    reverse_links: List[TraceLinkResponse] = Field(default_factory=list)


class CrossArtifactValidationRecordResponse(BaseModel):
    id: UUID
    project_id: UUID
    rule_id: str
    rule_name: str
    source_artifact_type: str
    source_artifact_id: str
    target_artifact_type: Optional[str] = None
    target_artifact_id: Optional[str] = None
    status: str  # VALID, WARNING, ERROR, ORPHAN
    reason: str
    evidence: Optional[str] = None
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class ValidationSummaryResponse(BaseModel):
    project_id: UUID
    total_rules_evaluated: int
    valid_count: int
    warning_count: int
    error_count: int
    orphan_count: int
    records: List[CrossArtifactValidationRecordResponse]


class DefectRemediationResponse(BaseModel):
    id: str
    rule_id: str
    status: str  # WARNING | ERROR | ORPHAN
    severity: str  # HIGH | MEDIUM | LOW
    source_artifact_type: str
    source_artifact_id: str
    source_artifact_name: Optional[str] = None
    issue_summary: str
    root_cause_explanation: str
    suggested_action: str
    target_agent: str  # qa | flux | sentinel | nova | ada | atlas
    action_type: str  # GENERATE_TESTS | CREATE_ENDPOINT | ADD_TABLE | MITIGATE_SECURITY | REVIEW_REQUIREMENT
    action_payload: Dict[str, Any] = Field(default_factory=dict)


class RemediationListResponse(BaseModel):
    project_id: UUID
    total_defects: int
    high_priority_count: int
    medium_priority_count: int
    low_priority_count: int
    remediations: List[DefectRemediationResponse]

