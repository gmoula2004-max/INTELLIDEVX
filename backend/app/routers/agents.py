import logging
from typing import List
from uuid import UUID
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

logger = logging.getLogger(__name__)


from app.core.database import get_db
from app.agents.registry import agent_registry, UnknownAgentException
from app.models.agent_activity import AgentActivity
from app.models.project import Project
from app.schemas.agent import (
    AgentRunRequest,
    AgentResult,
    AgentActivityResponse,
    ArchitectureResponse,
    DatabaseSchemaResponse,
    ApiSpecificationResponse,
    SecurityAuditResponse,
    ProjectPlanResponse,
    SrsDocumentResponse
)
from app.services.ada_service import execute_ada_for_project
from app.services.iris_service import execute_iris_for_project
from app.services.atlas_service import execute_atlas_for_project, get_architecture_for_project
from app.services.nova_service import execute_nova_for_project, get_database_schema_for_project
from app.services.flux_service import execute_flux_for_project, get_api_specification_for_project
from app.services.sentinel_service import execute_sentinel_for_project, get_security_audit_for_project
from app.services.orion_service import execute_orion_for_project, get_project_plan_for_project
from app.services.scribe_service import execute_scribe_for_project, get_srs_document_for_project

router = APIRouter(tags=["Agents"])

SUPPORTED_AGENTS = {"ada", "iris", "atlas", "nova", "flux", "sentinel", "orion", "scribe"}
FUTURE_AGENTS = set()


@router.post(
    "/api/agents/run",
    response_model=AgentResult,
    status_code=status.HTTP_200_OK,
    summary="Execute an AI Engineering Agent",
    description="Trigger real AI agent execution (Ada for requirements, Iris for quality, Atlas for architecture, Nova for database, or Flux for API design)."
)
def run_agent(
    request: AgentRunRequest,
    db: Session = Depends(get_db)
):
    """
    Execute an IntelliDevX agent on the specified project.

    - **ada**: Performs domain analysis and generates structured requirements into PostgreSQL.
    - **iris**: Performs ISO/IEC/IEEE 29148 quality analysis on requirements using spaCy + Gemini.
    - **atlas**: Synthesizes full-stack software architecture from requirements and quality insights.
    - **nova**: Synthesizes relational database design from requirements and architecture blueprints.
    - **flux**: Synthesizes RESTful API design specification from requirements, architecture, and database design.
    """
    agent_name = request.agent.strip().lower()

    if agent_name in FUTURE_AGENTS:
        raise HTTPException(
            status_code=status.HTTP_501_NOT_IMPLEMENTED,
            detail=f"Agent '{request.agent}' will be implemented in subsequent architectural phases."
        )

    if agent_name not in SUPPORTED_AGENTS:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=f"Unknown or unsupported agent '{request.agent}'. Supported agents: {sorted(list(SUPPORTED_AGENTS))}"
        )

    try:
        if agent_name == "ada":
            result = execute_ada_for_project(project_id=request.project_id, db=db)
        elif agent_name == "iris":
            result = execute_iris_for_project(
                project_id=request.project_id,
                requirement_id=request.requirement_id,
                db=db
            )
        elif agent_name == "atlas":
            result = execute_atlas_for_project(project_id=request.project_id, db=db)
        elif agent_name == "nova":
            result = execute_nova_for_project(project_id=request.project_id, db=db)
        elif agent_name == "flux":
            result = execute_flux_for_project(project_id=request.project_id, db=db)
        elif agent_name == "sentinel":
            result = execute_sentinel_for_project(project_id=request.project_id, db=db)
        elif agent_name == "orion":
            result = execute_orion_for_project(project_id=request.project_id, db=db)
        elif agent_name == "scribe":
            result = execute_scribe_for_project(project_id=request.project_id, db=db)
        else:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Unhandled agent routing for '{agent_name}'."
            )
    except HTTPException:
        raise
    except Exception as exc:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Agent execution encountered an unhandled error: {str(exc)}"
        )

    if not result.success:
        # Check if error was due to missing configuration
        if "is not configured" in (result.error or ""):
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail=result.error
            )
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=result.error
        )

    # Continuous Traceability Refresh: automatically refresh PostgreSQL RTM and validation
    # when an artifact-producing agent completes successfully
    if agent_name in {"ada", "atlas", "nova", "flux", "sentinel", "orion", "scribe"}:
        try:
            from app.services.traceability_service import traceability_service
            from app.services.validation_engine import validation_engine
            traceability_service.build_traceability(db, request.project_id)
            validation_engine.run_validation(db, request.project_id)
            logger.info(f"Continuous traceability refreshed in PostgreSQL after {agent_name} run for project {request.project_id}.")
        except Exception as t_err:
            logger.warning(f"Continuous traceability refresh note after {agent_name}: {t_err}")

    return result



@router.get(
    "/api/agents",
    summary="List available AI agents",
    description="Retrieve all registered and active IntelliDevX agents and their capabilities."
)
def list_agents():
    """
    Returns registered agents and their formal roles.
    """
    return {
        "active_agents": agent_registry.list_agents(),
        "roadmap_agents": []
    }


@router.get(
    "/api/projects/{project_id}/activities",
    response_model=List[AgentActivityResponse],
    summary="Get project agent execution history",
    description="Retrieve chronological audit log of all agent runs and task metrics for a project."
)
def get_project_activities(
    project_id: UUID,
    db: Session = Depends(get_db)
):
    """
    Retrieve audit history of agent runs for a project.
    """
    project = db.query(Project).filter(Project.id == project_id).first()
    if not project:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Project with ID '{project_id}' not found."
        )

    activities = (
        db.query(AgentActivity)
        .filter(AgentActivity.project_id == project_id)
        .order_by(AgentActivity.created_at.desc())
        .all()
    )
    return activities


@router.get(
    "/api/projects/{project_id}/architecture",
    response_model=ArchitectureResponse,
    summary="Get project software architecture",
    description="Retrieve the synthesized software architecture generated by Atlas for a project."
)
def get_project_architecture(
    project_id: UUID,
    db: Session = Depends(get_db)
):
    """
    Retrieve the architecture specification for a project.
    """
    return get_architecture_for_project(project_id=project_id, db=db)


@router.get(
    "/api/projects/{project_id}/database-schema",
    response_model=DatabaseSchemaResponse,
    summary="Get project database schema",
    description="Retrieve the relational database schema generated by Nova for a project."
)
def get_project_database_schema(
    project_id: UUID,
    db: Session = Depends(get_db)
):
    """
    Retrieve the database schema specification for a project.
    """
    return get_database_schema_for_project(project_id=project_id, db=db)


@router.get(
    "/api/projects/{project_id}/api-specification",
    response_model=ApiSpecificationResponse,
    summary="Get project API specification",
    description="Retrieve the RESTful API design specification generated by Flux for a project."
)
def get_project_api_specification(
    project_id: UUID,
    db: Session = Depends(get_db)
):
    """
    Retrieve the API specification for a project.
    """
    return get_api_specification_for_project(project_id=project_id, db=db)


@router.get(
    "/api/projects/{project_id}/security-audit",
    response_model=SecurityAuditResponse,
    summary="Get project security audit",
    description="Retrieve the security review and STRIDE threat modeling audit generated by Sentinel for a project."
)
def get_project_security_audit(
    project_id: UUID,
    db: Session = Depends(get_db)
):
    """
    Retrieve the security audit specification for a project.
    """
    return get_security_audit_for_project(project_id=project_id, db=db)


@router.get(
    "/api/projects/{project_id}/project-plan",
    response_model=ProjectPlanResponse,
    summary="Get project delivery plan",
    description="Retrieve the Agile delivery plan, WBS, sprint roadmap, and risk management plan generated by Orion for a project."
)
def get_project_plan(
    project_id: UUID,
    db: Session = Depends(get_db)
):
    """
    Retrieve the project plan specification for a project.
    """
    return get_project_plan_for_project(project_id=project_id, db=db)


@router.get(
    "/api/projects/{project_id}/srs",
    response_model=SrsDocumentResponse,
    summary="Get project SRS document",
    description="Retrieve the Software Requirements Specification (SRS) generated by Scribe for a project."
)
def get_project_srs(
    project_id: UUID,
    db: Session = Depends(get_db)
):
    """
    Retrieve the Software Requirements Specification (SRS) for a project.
    """
    return get_srs_document_for_project(project_id=project_id, db=db)




