from datetime import datetime
from typing import Optional, List, Any, Literal
from uuid import UUID
from pydantic import BaseModel, ConfigDict, Field

RequirementType = Literal["functional", "non_functional", "user_story"]
RequirementSource = Literal["ada_real", "manual"]


class QualityAnalysisBase(BaseModel):
    overall_score: float = Field(..., ge=0, le=100, description="Overall quality score (0-100)")
    completeness_score: float = Field(..., ge=0, le=100, description="Completeness score (0-100)")
    clarity_score: float = Field(..., ge=0, le=100, description="Clarity score (0-100)")
    ambiguity_score: float = Field(..., ge=0, le=100, description="Ambiguity score (0-100)")
    issues: Optional[List[Any]] = Field(default_factory=list, description="List of detected issues")
    suggested_rewrite: Optional[str] = Field(default=None, description="Suggested revision of requirement")


class QualityAnalysisCreate(QualityAnalysisBase):
    requirement_id: UUID


class QualityAnalysisResponse(QualityAnalysisBase):
    id: UUID
    requirement_id: UUID
    analyzed_at: datetime

    model_config = ConfigDict(from_attributes=True)


class RequirementBase(BaseModel):
    """Base schema for Requirement."""
    text: str = Field(..., min_length=1, description="Requirement description / content")
    type: RequirementType = Field(..., description="Requirement category: functional, non_functional, or user_story")
    priority: Optional[str] = Field(default="medium", max_length=50, description="Priority: high, medium, low")
    status: Optional[str] = Field(default="draft", max_length=50, description="Status: draft, verified, approved, etc.")
    source: Optional[RequirementSource] = Field(default="manual", description="Origin source: ada_real or manual")


class RequirementCreate(RequirementBase):
    """Schema for creating a Requirement."""
    pass


class RequirementUpdate(BaseModel):
    """Schema for updating a Requirement (partial update)."""
    text: Optional[str] = Field(default=None, min_length=1)
    type: Optional[RequirementType] = Field(default=None)
    priority: Optional[str] = Field(default=None, max_length=50)
    status: Optional[str] = Field(default=None, max_length=50)
    source: Optional[RequirementSource] = Field(default=None)


class RequirementResponse(BaseModel):
    """Schema for Requirement responses."""
    id: UUID
    project_id: UUID
    text: str
    type: str
    priority: str
    status: str
    source: str
    created_at: datetime
    quality_analysis: Optional[QualityAnalysisResponse] = None

    model_config = ConfigDict(from_attributes=True)
