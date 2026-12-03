"""
Pydantic Schemas for Phase 7 Project Summary and Unified SDLC Workspace.
Authoritative response models aggregating artifact counts, agent statuses,
traceability coverage, and activity logs.
"""

from datetime import datetime
from typing import Any, Dict, List, Optional
from uuid import UUID
from pydantic import BaseModel, Field


class RequirementSummary(BaseModel):
    total: int = 0
    functional: int = 0
    non_functional: int = 0
    user_stories: int = 0
    status: str = "NOT_STARTED"  # NOT_STARTED | READY


class ArchitectureSummary(BaseModel):
    components: int = 0
    patterns: int = 0
    status: str = "NOT_STARTED"


class DatabaseSummary(BaseModel):
    tables: int = 0
    relationships: int = 0
    status: str = "NOT_STARTED"


class ApiSummary(BaseModel):
    endpoints: int = 0
    status: str = "NOT_STARTED"


class SecuritySummary(BaseModel):
    threats: int = 0
    controls: int = 0
    security_score: Optional[float] = None
    status: str = "NOT_STARTED"


class TestingSummary(BaseModel):
    test_cases: int = 0
    status: str = "NOT_STARTED"


class PlanningSummary(BaseModel):
    sprints: int = 0
    tasks: int = 0
    status: str = "NOT_STARTED"


class SrsSummary(BaseModel):
    sections: int = 0
    version: Optional[str] = None
    status: str = "NOT_STARTED"


class TraceabilitySummaryMetrics(BaseModel):
    coverage: float = 0.0
    valid: int = 0
    warning: int = 0
    error: int = 0
    orphan: int = 0
    status: str = "NOT_STARTED"


class AgentStatusSummary(BaseModel):
    ada: str = "not_started"  # not_started | in_progress | completed | failed
    iris: str = "not_started"
    atlas: str = "not_started"
    nova: str = "not_started"
    flux: str = "not_started"
    sentinel: str = "not_started"
    orion: str = "not_started"
    scribe: str = "not_started"


class RecentActivityItem(BaseModel):
    id: str
    agent_name: str
    task: str
    status: str
    duration_ms: Optional[float] = None
    created_at: str


class ProjectSummaryResponse(BaseModel):
    project_id: UUID
    project_name: str
    description: Optional[str] = None
    domain: str
    status: str
    workflow_completion: float = Field(..., description="Percentage of ready artifact stages (0-100%)")
    requirements: RequirementSummary
    architecture: ArchitectureSummary
    database: DatabaseSummary
    api: ApiSummary
    security: SecuritySummary
    testing: TestingSummary
    planning: PlanningSummary
    srs: SrsSummary
    traceability: TraceabilitySummaryMetrics
    agents: AgentStatusSummary
    recent_activities: List[RecentActivityItem] = Field(default_factory=list)
    created_at: datetime
    last_updated: datetime
