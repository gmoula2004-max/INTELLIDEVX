"""
API Router for Requirement Traceability Matrix (RTM) and Cross-Artifact Validation.
Provides database-authoritative traceability queries, bidirectional links, and consistency auditing.
"""

import logging
from typing import Optional
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.models.project import Project
from app.schemas.traceability import (
    TraceabilityMatrixResponse,
    BidirectionalTraceResponse,
    ValidationSummaryResponse,
    RemediationListResponse,
)
from app.services.traceability_service import traceability_service
from app.services.validation_engine import validation_engine
from app.services.remediation_service import remediation_service


logger = logging.getLogger(__name__)

router = APIRouter(
    prefix="/api/projects/{project_id}",
    tags=["Traceability & Validation"]
)


@router.get(
    "/traceability",
    response_model=TraceabilityMatrixResponse,
    summary="Get project requirement traceability matrix"
)
def get_project_traceability(
    project_id: UUID,
    status_filter: Optional[str] = Query(None, description="Filter by status: VALID, WARNING, ERROR, ORPHAN, or ALL"),
    target_type: Optional[str] = Query(None, description="Filter by target artifact type"),
    db: Session = Depends(get_db)
):
    """
    Retrieves the persisted requirement traceability matrix for the specified project.
    If traceability has not yet been computed, it is automatically built and persisted.
    """
    project = db.get(Project, project_id)
    if not project:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Project {project_id} not found."
        )

    trace_data = traceability_service.get_traceability(
        db=db,
        project_id=project_id,
        status_filter=status_filter,
        target_type_filter=target_type
    )

    # If no links exist yet, build initial matrix
    if not trace_data["links"] and not status_filter and not target_type:
        trace_data = traceability_service.build_traceability(db=db, project_id=project_id)

    return trace_data


@router.post(
    "/traceability/build",
    response_model=TraceabilityMatrixResponse,
    summary="Build or refresh requirement traceability matrix"
)
def build_project_traceability(
    project_id: UUID,
    db: Session = Depends(get_db)
):
    """
    Recomputes and persists bidirectional semantic trace links between requirements
    and all project SDLC artifacts using SemanticService and PostgreSQL.
    """
    project = db.get(Project, project_id)
    if not project:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Project {project_id} not found."
        )

    try:
        return traceability_service.build_traceability(db=db, project_id=project_id)
    except Exception as exc:
        logger.error(f"Failed to build traceability for project {project_id}: {exc}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to build traceability matrix: {str(exc)}"
        )


@router.get(
    "/traceability/bidirectional",
    response_model=BidirectionalTraceResponse,
    summary="Get bidirectional trace links for a specific artifact"
)
def get_bidirectional_trace(
    project_id: UUID,
    artifact_type: str = Query(..., description="Type of artifact: requirement, api_endpoint, database_table, etc."),
    artifact_id: str = Query(..., description="Unique ID of the artifact"),
    db: Session = Depends(get_db)
):
    """
    Retrieves bidirectional trace links for an artifact from PostgreSQL.
    Answers both forward (Requirement -> Artifact) and reverse (Artifact -> Requirement).
    """
    project = db.get(Project, project_id)
    if not project:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Project {project_id} not found."
        )

    return traceability_service.get_bidirectional_trace(
        db=db,
        project_id=project_id,
        artifact_type=artifact_type,
        artifact_id=artifact_id
    )


@router.get(
    "/validation",
    response_model=ValidationSummaryResponse,
    summary="Get cross-artifact semantic validation report"
)
def get_cross_artifact_validation(
    project_id: UUID,
    db: Session = Depends(get_db)
):
    """
    Retrieves persisted cross-artifact validation findings evaluating consistency
    between requirements, architecture, database schemas, APIs, security, and tests.
    """
    project = db.get(Project, project_id)
    if not project:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Project {project_id} not found."
        )

    val_data = validation_engine.get_validation(db=db, project_id=project_id)
    if not val_data["records"]:
        val_data = validation_engine.run_validation(db=db, project_id=project_id)

    return val_data


@router.post(
    "/validation/run",
    response_model=ValidationSummaryResponse,
    summary="Execute cross-artifact validation engine"
)
def run_cross_artifact_validation(
    project_id: UUID,
    db: Session = Depends(get_db)
):
    """
    Executes cross-artifact validation rules and persists findings to PostgreSQL.
    """
    project = db.get(Project, project_id)
    if not project:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Project {project_id} not found."
        )

    try:
        return validation_engine.run_validation(db=db, project_id=project_id)
    except Exception as exc:
        logger.error(f"Failed to run validation for project {project_id}: {exc}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to run cross-artifact validation: {str(exc)}"
        )


@router.get(
    "/remediations",
    response_model=RemediationListResponse,
    summary="Get explainable advisory defect remediations"
)
def get_defect_remediations(
    project_id: UUID,
    db: Session = Depends(get_db)
):
    """
    Retrieves explainable, advisory defect remediation suggestions based on
    persisted cross-artifact validation records.
    Provides root causes, proposed actions, and mapped target agents.
    Does NOT mutate artifacts automatically.
    """
    project = db.get(Project, project_id)
    if not project:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Project {project_id} not found."
        )

    try:
        return remediation_service.get_remediations(db=db, project_id=project_id)
    except Exception as exc:
        logger.error(f"Failed to synthesize remediations for project {project_id}: {exc}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to synthesize defect remediations: {str(exc)}"
        )

