"""
Workflows API Router for IntelliDevX Multi-Agent SDLC Orchestration.
"""

from typing import List, Optional
from uuid import UUID
from fastapi import APIRouter, Depends, status
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.orchestration.runner import run_full_sdlc_workflow

router = APIRouter(prefix="/api/workflows", tags=["Workflows"])


class WorkflowRunRequest(BaseModel):
    project_id: UUID = Field(..., description="UUID of the project to execute SDLC workflow for.")
    quality_threshold: Optional[float] = Field(None, ge=0.0, le=100.0, description="Optional quality threshold override.")
    max_revisions: Optional[int] = Field(None, ge=0, le=10, description="Optional max revisions override.")


class WorkflowRunResponse(BaseModel):
    success: bool
    workflow: str
    project_id: str
    completed_agents: List[str]
    workflow_status: str
    current_agent: Optional[str] = None
    quality_score: Optional[float] = None
    quality_threshold: float
    revision_count: int
    errors: List[str] = []


@router.post(
    "/run",
    response_model=WorkflowRunResponse,
    status_code=status.HTTP_200_OK,
    summary="Execute Full Multi-Agent SDLC Workflow"
)
def run_workflow(
    request: WorkflowRunRequest,
    db: Session = Depends(get_db)
):
    """
    Executes the full LangGraph-orchestrated SDLC multi-agent workflow:
    Ada -> Iris -> [Quality Gate] -> Atlas -> Nova -> Flux -> Sentinel -> Orion -> Scribe.
    """
    result = run_full_sdlc_workflow(
        project_id=request.project_id,
        db=db,
        quality_threshold=request.quality_threshold,
        max_revisions=request.max_revisions
    )
    return result
