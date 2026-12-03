from typing import List
from uuid import UUID
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from sqlalchemy import func

from app.core.database import get_db
from app.models.project import Project
from app.models.requirement import Requirement
from app.schemas.project import ProjectCreate, ProjectUpdate, ProjectResponse

router = APIRouter(prefix="/api/projects", tags=["Projects"])


@router.post("", response_model=ProjectResponse, status_code=status.HTTP_201_CREATED)
def create_project(project_in: ProjectCreate, db: Session = Depends(get_db)):
    """
    Create a new project in the database.
    """
    db_project = Project(
        name=project_in.name,
        description=project_in.description,
        target_users=project_in.target_users,
        status=project_in.status or "draft"
    )
    db.add(db_project)
    db.commit()
    db.refresh(db_project)
    
    # Calculate requirement count (0 on creation)
    response_data = ProjectResponse.model_validate(db_project)
    response_data.requirement_count = 0
    return response_data


@router.get("", response_model=List[ProjectResponse])
def list_projects(
    skip: int = 0,
    limit: int = 100,
    db: Session = Depends(get_db)
):
    """
    Retrieve all projects with their requirement counts.
    """
    # Query projects along with requirement counts
    projects = (
        db.query(Project)
        .order_by(Project.created_at.desc())
        .offset(skip)
        .limit(limit)
        .all()
    )
    
    result = []
    for proj in projects:
        req_count = db.query(func.count(Requirement.id)).filter(Requirement.project_id == proj.id).scalar() or 0
        p_res = ProjectResponse.model_validate(proj)
        p_res.requirement_count = req_count
        result.append(p_res)
        
    return result


@router.get("/{id}", response_model=ProjectResponse)
def get_project(id: UUID, db: Session = Depends(get_db)):
    """
    Retrieve a specific project by UUID.
    """
    project = db.query(Project).filter(Project.id == id).first()
    if not project:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Project with ID '{id}' not found"
        )
    
    req_count = db.query(func.count(Requirement.id)).filter(Requirement.project_id == project.id).scalar() or 0
    response_data = ProjectResponse.model_validate(project)
    response_data.requirement_count = req_count
    return response_data


@router.patch("/{id}", response_model=ProjectResponse)
def update_project(id: UUID, project_update: ProjectUpdate, db: Session = Depends(get_db)):
    """
    Update a project by UUID (partial update).
    """
    project = db.query(Project).filter(Project.id == id).first()
    if not project:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Project with ID '{id}' not found"
        )

    update_data = project_update.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(project, field, value)

    db.commit()
    db.refresh(project)

    req_count = db.query(func.count(Requirement.id)).filter(Requirement.project_id == project.id).scalar() or 0
    response_data = ProjectResponse.model_validate(project)
    response_data.requirement_count = req_count
    return response_data


@router.delete("/{id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_project(id: UUID, db: Session = Depends(get_db)):
    """
    Delete a project and cascade delete all associated requirements and analyses.
    """
    project = db.query(Project).filter(Project.id == id).first()
    if not project:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Project with ID '{id}' not found"
        )

    db.delete(project)
    db.commit()
    return None
