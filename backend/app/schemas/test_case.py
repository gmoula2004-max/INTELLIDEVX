from datetime import datetime
from typing import List, Optional
from uuid import UUID
from pydantic import BaseModel, ConfigDict, Field


class TestCaseItem(BaseModel):
    """Schema for an individual test case."""
    __test__ = False
    test_case_id: str = Field(..., description="Unique test case identifier (e.g. TC-001)")
    requirement_id: Optional[str] = Field(default=None, description="Linked requirement ID (e.g. FR-001)")
    title: Optional[str] = Field(default=None, description="Descriptive test case title")
    scenario: str = Field(..., description="Scenario under test")
    preconditions: Optional[str] = Field(default=None, description="System state preconditions")
    steps: List[str] = Field(default_factory=list, description="Step-by-step test execution actions")
    test_data: Optional[str] = Field(default=None, description="Test inputs and mock data")
    expected_result: str = Field(..., description="Verification expectation")
    priority: str = Field(default="medium", description="Priority level: high, medium, low")
    test_type: str = Field(default="functional", description="Test type: functional, negative, validation, boundary, security")


class TestCaseResponse(TestCaseItem):
    """Response schema for a persisted test case."""
    __test__ = False
    id: UUID
    project_id: UUID
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class TestCaseListResponse(BaseModel):
    """Response schema for a list of test cases."""
    __test__ = False
    total_count: int
    project_id: UUID
    test_cases: List[TestCaseResponse]
