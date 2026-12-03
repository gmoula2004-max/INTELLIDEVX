from typing import List
from uuid import UUID
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.models.project import Project
from app.models.requirement import Requirement
from app.schemas.requirement import (
    RequirementCreate,
    RequirementUpdate,
    RequirementResponse
)

router = APIRouter(tags=["Requirements"])

ALLOWED_TYPES = {"functional", "non_functional", "user_story"}
ALLOWED_SOURCES = {"ada_real", "manual"}


@router.post(
    "/api/projects/{project_id}/requirements",
    response_model=RequirementResponse,
    status_code=status.HTTP_201_CREATED
)
def create_project_requirement(
    project_id: UUID,
    req_in: RequirementCreate,
    db: Session = Depends(get_db)
):
    """
    Create a requirement for a specified project.
    """
    project = db.query(Project).filter(Project.id == project_id).first()
    if not project:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Project with ID '{project_id}' does not exist"
        )

    if req_in.type not in ALLOWED_TYPES:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=f"Invalid requirement type '{req_in.type}'. Allowed: {list(ALLOWED_TYPES)}"
        )

    if req_in.source not in ALLOWED_SOURCES:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=f"Invalid source '{req_in.source}'. Allowed: {list(ALLOWED_SOURCES)}"
        )

    db_req = Requirement(
        project_id=project_id,
        text=req_in.text,
        type=req_in.type,
        priority=req_in.priority or "medium",
        status=req_in.status or "draft",
        source=req_in.source or "manual"
    )
    db.add(db_req)
    db.commit()
    db.refresh(db_req)
    return db_req


@router.get(
    "/api/projects/{project_id}/requirements",
    response_model=List[RequirementResponse]
)
def list_project_requirements(
    project_id: UUID,
    db: Session = Depends(get_db)
):
    """
    Retrieve all requirements associated with a specific project.
    """
    project = db.query(Project).filter(Project.id == project_id).first()
    if not project:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Project with ID '{project_id}' does not exist"
        )

    requirements = (
        db.query(Requirement)
        .filter(Requirement.project_id == project_id)
        .order_by(Requirement.created_at.asc())
        .all()
    )
    return requirements


@router.get(
    "/api/requirements/{requirement_id}",
    response_model=RequirementResponse
)
def get_requirement(
    requirement_id: UUID,
    db: Session = Depends(get_db)
):
    """
    Retrieve a specific requirement by its ID.
    """
    requirement = db.query(Requirement).filter(Requirement.id == requirement_id).first()
    if not requirement:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Requirement with ID '{requirement_id}' not found"
        )
    return requirement


@router.patch(
    "/api/projects/{project_id}/requirements/{requirement_id}",
    response_model=RequirementResponse
)
def update_project_requirement(
    project_id: UUID,
    requirement_id: UUID,
    req_update: RequirementUpdate,
    db: Session = Depends(get_db)
):
    """
    Update a specific requirement of a project.
    """
    project = db.query(Project).filter(Project.id == project_id).first()
    if not project:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Project with ID '{project_id}' does not exist"
        )

    requirement = (
        db.query(Requirement)
        .filter(Requirement.id == requirement_id, Requirement.project_id == project_id)
        .first()
    )
    if not requirement:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Requirement with ID '{requirement_id}' not found in project '{project_id}'"
        )

    update_data = req_update.model_dump(exclude_unset=True)
    if "type" in update_data and update_data["type"] not in ALLOWED_TYPES:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=f"Invalid requirement type '{update_data['type']}'. Allowed: {list(ALLOWED_TYPES)}"
        )
    if "source" in update_data and update_data["source"] not in ALLOWED_SOURCES:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=f"Invalid source '{update_data['source']}'. Allowed: {list(ALLOWED_SOURCES)}"
        )

    for field, value in update_data.items():
        setattr(requirement, field, value)

    db.commit()
    db.refresh(requirement)
    return requirement


@router.delete(
    "/api/projects/{project_id}/requirements/{requirement_id}",
    status_code=status.HTTP_204_NO_CONTENT
)
def delete_project_requirement(
    project_id: UUID,
    requirement_id: UUID,
    db: Session = Depends(get_db)
):
    """
    Delete a specific requirement from a project.
    """
    project = db.query(Project).filter(Project.id == project_id).first()
    if not project:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Project with ID '{project_id}' does not exist"
        )

    requirement = (
        db.query(Requirement)
        .filter(Requirement.id == requirement_id, Requirement.project_id == project_id)
        .first()
    )
    if not requirement:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Requirement with ID '{requirement_id}' not found in project '{project_id}'"
        )

    db.delete(requirement)
    db.commit()
    return None
