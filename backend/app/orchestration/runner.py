"""
Workflow Runner Service for IntelliDevX Multi-Agent SDLC Orchestration.
"""

import logging
from typing import Any, Dict, Optional
from uuid import UUID
from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.core.config import settings
from app.models.project import Project
from app.orchestration.state import ProjectState
from app.orchestration.graph import build_sdlc_graph

logger = logging.getLogger(__name__)


def run_full_sdlc_workflow(
    project_id: UUID,
    db: Session,
    quality_threshold: Optional[float] = None,
    max_revisions: Optional[int] = None
) -> Dict[str, Any]:
    """
    Executes the full IntelliDevX SDLC multi-agent workflow for a project.

    Steps:
    1. Validate project existence & description in PostgreSQL.
    2. Initialize ProjectState.
    3. Build & execute the compiled LangGraph pipeline.
    4. Return standardized workflow execution result.
    """
    # 1. Validate project existence
    project = db.query(Project).filter(Project.id == project_id).first()
    if not project:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Project with ID '{project_id}' not found."
        )

    if not project.description or not project.description.strip():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Project '{project.name}' has no problem statement/description."
        )

    effective_threshold = (
        quality_threshold if quality_threshold is not None else settings.QUALITY_THRESHOLD
    )
    effective_max_revisions = (
        max_revisions if max_revisions is not None else settings.MAX_REQUIREMENT_REVISIONS
    )

    # 2. Compute canonical Domain Blueprint (Single Source of Truth)
    from app.services.blueprint_service import blueprint_service
    blueprint_envelope = blueprint_service.generate_blueprint(
        problem_statement=project.description,
        project_name=project.name,
        project_id=str(project.id)
    )
    blueprint_dict = blueprint_envelope.blueprint.model_dump()

    # 3. Initialize strongly-typed ProjectState
    initial_state: ProjectState = {
        "project_id": str(project.id),
        "project_name": project.name,
        "project_description": project.description,
        "target_users": project.target_users,
        "domain_blueprint": blueprint_dict,
        "requirements": None,
        "quality_report": None,
        "architecture": None,
        "database_schema": None,
        "api_specification": None,
        "security_audit": None,
        "project_plan": None,
        "srs_document": None,
        "quality_score": None,
        "quality_threshold": effective_threshold,
        "revision_count": 0,
        "max_revisions": effective_max_revisions,
        "current_agent": None,
        "agent_status": {},
        "agent_activities": [],
        "completed_agents": [],
        "errors": [],
        "workflow_status": "running"
    }

    # 4. Compile LangGraph workflow
    graph = build_sdlc_graph()

    logger.info(
        f"Starting SDLC workflow for project '{project.name}' ({project_id}) "
        f"with quality_threshold={effective_threshold}, max_revisions={effective_max_revisions}."
    )

    # 4. Execute workflow
    try:
        final_state = graph.invoke(
            initial_state,
            config={"configurable": {"db": db}}
        )
    except Exception as exc:
        logger.error(f"SDLC workflow execution failed with unhandled exception: {exc}", exc_info=True)
        return {
            "success": False,
            "workflow": "full_sdlc",
            "project_id": str(project.id),
            "completed_agents": [],
            "workflow_status": "failed",
            "current_agent": "orchestrator",
            "quality_score": None,
            "quality_threshold": effective_threshold,
            "revision_count": 0,
            "errors": [f"Orchestration runtime exception: {str(exc)}"]
        }

    workflow_status_val = final_state.get("workflow_status", "failed")
    is_success = workflow_status_val == "completed"

    return {
        "success": is_success,
        "workflow": "full_sdlc",
        "project_id": str(project.id),
        "completed_agents": final_state.get("completed_agents", []),
        "workflow_status": workflow_status_val,
        "current_agent": final_state.get("current_agent"),
        "quality_score": final_state.get("quality_score"),
        "quality_threshold": effective_threshold,
        "revision_count": final_state.get("revision_count", 0),
        "errors": final_state.get("errors", [])
    }
