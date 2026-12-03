from datetime import datetime
from typing import Optional
from uuid import UUID
from pydantic import BaseModel, ConfigDict, Field


class ProjectBase(BaseModel):
    """Base schema for Project."""
    name: str = Field(..., min_length=1, max_length=255, description="Project name")
    description: Optional[str] = Field(default=None, description="Detailed problem statement or description")
    target_users: Optional[str] = Field(default=None, max_length=500, description="Target user personas")
    status: Optional[str] = Field(default="draft", max_length=50, description="Current project status")


class ProjectCreate(ProjectBase):
    """Schema for creating a new Project."""
    pass


class ProjectUpdate(BaseModel):
    """Schema for updating an existing Project (partial update)."""
    name: Optional[str] = Field(default=None, min_length=1, max_length=255)
    description: Optional[str] = Field(default=None)
    target_users: Optional[str] = Field(default=None, max_length=500)
    status: Optional[str] = Field(default=None, max_length=50)


class ProjectResponse(ProjectBase):
    """Schema for Project responses."""
    id: UUID
    status: str
    created_at: datetime
    updated_at: datetime
    requirement_count: Optional[int] = Field(default=0, description="Count of associated requirements")

    model_config = ConfigDict(from_attributes=True)
