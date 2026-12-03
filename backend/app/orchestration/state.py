"""
LangGraph Project State Definition for IntelliDevX SDLC Multi-Agent Orchestration.
"""

from typing import TypedDict, Optional, List, Dict, Any


class ProjectState(TypedDict, total=False):
    """
    Strongly typed shared state coordinating the 8 IntelliDevX SDLC agents:
    Ada, Iris, Atlas, Nova, Flux, Sentinel, Orion, and Scribe.
    
    PostgreSQL remains the primary authoritative storage for artifacts;
    this state encapsulates runtime coordination, conditional gates,
    and execution telemetry.
    """
    # Project Identity
    project_id: str
    project_name: str
    project_description: str
    target_users: Optional[str]

    # Artifact Summaries / Snapshots
    requirements: Optional[List[Dict[str, Any]]]
    quality_report: Optional[Dict[str, Any]]
    architecture: Optional[Dict[str, Any]]
    database_schema: Optional[Dict[str, Any]]
    api_specification: Optional[Dict[str, Any]]
    security_audit: Optional[Dict[str, Any]]
    project_plan: Optional[Dict[str, Any]]
    srs_document: Optional[Dict[str, Any]]

    # Quality Gate & Revision Control
    quality_score: Optional[float]
    quality_threshold: float
    revision_count: int
    max_revisions: int

    # Agent Lifecycle & Telemetry
    current_agent: Optional[str]
    agent_status: Dict[str, str]
    agent_activities: List[str]
    completed_agents: List[str]

    # Canonical Domain Blueprint (Single Source of Truth for problem domain)
    domain_blueprint: Optional[Dict[str, Any]]

    # Workflow Management
    errors: List[str]
    workflow_status: str  # "pending" | "running" | "completed" | "failed" | "blocked"

