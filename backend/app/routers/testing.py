from typing import List
from uuid import UUID
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.models.project import Project
from app.schemas.test_case import TestCaseResponse, TestCaseListResponse
from app.services.testing_service import get_test_cases_for_project, generate_and_save_test_cases

router = APIRouter(prefix="/api/projects/{project_id}/test-cases", tags=["Testing"])


@router.get("", response_model=List[TestCaseResponse])
def get_project_test_cases(project_id: UUID, db: Session = Depends(get_db)):
    """
    Retrieve all persisted test cases for a project.
    If no test cases exist yet, automatically generates them from requirements.
    """
    project = db.query(Project).filter(Project.id == project_id).first()
    if not project:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Project with ID '{project_id}' not found"
        )

    cases = get_test_cases_for_project(db, project_id)
    if not cases:
        # Generate automatically if requirements exist
        cases = generate_and_save_test_cases(db, project_id)
    return cases


@router.post("/generate", response_model=List[TestCaseResponse])
def generate_project_test_cases(project_id: UUID, db: Session = Depends(get_db)):
    """
    Generate (or re-generate) test cases for a project from its functional requirements.
    """
    project = db.query(Project).filter(Project.id == project_id).first()
    if not project:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Project with ID '{project_id}' not found"
        )

    cases = generate_and_save_test_cases(db, project_id)
    return cases
