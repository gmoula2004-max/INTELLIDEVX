"""
Pydantic Schemas for Phase 8: Professional Artifact Export & Complete SDLC Reporting.
Strongly typed models for all 12 report types and metadata.
"""

from datetime import datetime
from typing import Any, Dict, List, Optional, Union
from uuid import UUID
from pydantic import BaseModel, Field


class ReportMetadata(BaseModel):
    project_id: UUID
    project_name: str
    domain: str
    report_type: str
    intellidevx_version: str = "1.0.0"
    generated_at: str
    status: str = "READY"  # READY | NOT_STARTED


class RequirementItem(BaseModel):
    id: str
    text: str
    type: str  # functional | non_functional | user_story
    priority: str
    status: str


class RequirementsReportData(BaseModel):
    metadata: ReportMetadata
    total_requirements: int = 0
    functional_requirements: List[RequirementItem] = Field(default_factory=list)
    non_functional_requirements: List[RequirementItem] = Field(default_factory=list)
    user_stories: List[RequirementItem] = Field(default_factory=list)
    summary: str = ""


class QualityIssueItem(BaseModel):
    issue_id: str
    rule_id: str
    description: str
    severity: str
    recommendation: Optional[str] = None


class QualityReportData(BaseModel):
    metadata: ReportMetadata
    overall_score: Optional[float] = None
    iso_characteristics: Dict[str, float] = Field(default_factory=dict)
    ambiguity_findings: List[str] = Field(default_factory=list)
    completeness_findings: List[str] = Field(default_factory=list)
    consistency_findings: List[str] = Field(default_factory=list)
    testability_findings: List[str] = Field(default_factory=list)
    issues: List[QualityIssueItem] = Field(default_factory=list)
    recommendations: List[str] = Field(default_factory=list)


class ComponentItem(BaseModel):
    id: str
    name: str
    responsibility: str = ""
    technology: str = ""


class ArchitectureReportData(BaseModel):
    metadata: ReportMetadata
    architecture_style: str = ""
    architecture_pattern: str = ""
    architecture_summary: str = ""
    components: List[ComponentItem] = Field(default_factory=list)
    services: List[Dict[str, Any]] = Field(default_factory=list)
    frontend: Dict[str, Any] = Field(default_factory=dict)
    backend: Dict[str, Any] = Field(default_factory=dict)
    database: Dict[str, Any] = Field(default_factory=dict)
    external_integrations: List[Dict[str, Any]] = Field(default_factory=list)
    scalability_considerations: List[str] = Field(default_factory=list)
    security_considerations: List[str] = Field(default_factory=list)


class ColumnItem(BaseModel):
    name: str
    type: str
    primary_key: bool = False
    nullable: bool = True


class TableItem(BaseModel):
    name: str
    description: str = ""
    columns: List[ColumnItem] = Field(default_factory=list)


class DatabaseReportData(BaseModel):
    metadata: ReportMetadata
    database_type: str = "PostgreSQL"
    schema_summary: str = ""
    tables: List[TableItem] = Field(default_factory=list)
    relationships: List[Dict[str, Any]] = Field(default_factory=list)
    indexes: List[Dict[str, Any]] = Field(default_factory=list)
    generated_ddl_artifact: Optional[str] = None


class EndpointItem(BaseModel):
    method: str
    path: str
    summary: str = ""
    description: str = ""
    auth_required: bool = False
    parameters: List[Dict[str, Any]] = Field(default_factory=list)
    responses: Dict[str, Any] = Field(default_factory=dict)


class ApiReportData(BaseModel):
    metadata: ReportMetadata
    api_style: str = "REST"
    base_path: str = "/api"
    version: str = "v1"
    api_summary: str = ""
    endpoints: List[EndpointItem] = Field(default_factory=list)
    authentication: Dict[str, Any] = Field(default_factory=dict)


class ThreatItem(BaseModel):
    threat_id: str
    category: str  # STRIDE
    description: str
    severity: str = "medium"
    mitigation: str = ""


class SecurityReportData(BaseModel):
    metadata: ReportMetadata
    security_score: Optional[float] = None
    risk_level: str = "medium"
    security_summary: str = ""
    threat_model: List[ThreatItem] = Field(default_factory=list)
    recommendations: List[Union[str, Dict[str, Any]]] = Field(default_factory=list)
    compliance_considerations: List[Union[str, Dict[str, Any]]] = Field(default_factory=list)
    vulnerabilities: List[Dict[str, Any]] = Field(default_factory=list)


class TestCaseItem(BaseModel):
    test_case_id: str
    requirement_id: Optional[str] = None
    title: Optional[str] = None
    scenario: str
    expected_result: str
    priority: str = "medium"
    test_type: str = "functional"


class TestingReportData(BaseModel):
    metadata: ReportMetadata
    qa_engine: str = "Deterministic QA validation/testing subsystem"
    total_tests: int = 0
    test_cases: List[TestCaseItem] = Field(default_factory=list)


class SprintItem(BaseModel):
    id: str
    name: str
    goal: str = ""
    duration: str = "2 weeks"
    tasks: List[str] = Field(default_factory=list)


class TaskItem(BaseModel):
    task_id: str
    title: str
    description: str = ""
    priority: str = "medium"
    assigned_role: str = ""


class PlanningReportData(BaseModel):
    metadata: ReportMetadata
    methodology: str = "Agile Scrum"
    project_duration: str = "8 weeks"
    team_size: int = 5
    roadmap_summary: str = ""
    sprints: List[SprintItem] = Field(default_factory=list)
    tasks: List[TaskItem] = Field(default_factory=list)
    risks: List[Dict[str, Any]] = Field(default_factory=list)


class SrsSectionItem(BaseModel):
    id: str
    title: str
    content: str = ""


class SrsReportData(BaseModel):
    metadata: ReportMetadata
    document_title: str
    document_version: str
    document_status: str
    executive_summary: str
    sections: List[SrsSectionItem] = Field(default_factory=list)
    markdown_content: Optional[str] = None


class TraceLinkItem(BaseModel):
    source_id: str
    source_name: str
    target_id: str
    target_name: str
    target_type: str
    relationship_type: str
    similarity_score: float
    validation_status: str
    evidence: str = ""


class TraceabilityReportData(BaseModel):
    metadata: ReportMetadata
    coverage_percent: float = 0.0
    total_requirements: int = 0
    mapped_requirements: int = 0
    valid_links: int = 0
    warning_links: int = 0
    error_links: int = 0
    orphan_requirements: int = 0
    links: List[TraceLinkItem] = Field(default_factory=list)
    orphans: List[Dict[str, Any]] = Field(default_factory=list)


class ValidationIssueItem(BaseModel):
    rule_id: str
    severity: str
    source_artifact: str
    target_artifact: Optional[str] = None
    message: str
    evidence: str = ""
    suggested_action: str = ""


class ValidationReportData(BaseModel):
    metadata: ReportMetadata
    total_defects: int = 0
    high_severity_count: int = 0
    medium_severity_count: int = 0
    low_severity_count: int = 0
    defects: List[ValidationIssueItem] = Field(default_factory=list)


class CompleteProjectReportData(BaseModel):
    metadata: ReportMetadata
    requirements: RequirementsReportData
    quality: QualityReportData
    architecture: ArchitectureReportData
    database: DatabaseReportData
    api: ApiReportData
    security: SecurityReportData
    testing: TestingReportData
    planning: PlanningReportData
    srs: SrsReportData
    traceability: TraceabilityReportData
    validation: ValidationReportData
    workflow_completion: float = 0.0


class ReportListItem(BaseModel):
    id: str
    title: str
    description: str
    agent_or_subsystem: str
    status: str  # READY | NOT_STARTED
    export_formats: List[str] = Field(default_factory=lambda: ["pdf", "json", "markdown"])


class ReportListResponse(BaseModel):
    project_id: UUID
    project_name: str
    domain: str
    reports: List[ReportListItem]
