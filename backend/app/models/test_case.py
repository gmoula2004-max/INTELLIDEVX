import uuid
from datetime import datetime, timezone
from sqlalchemy import Column, String, Text, DateTime, ForeignKey, Uuid, JSON
from sqlalchemy.dialects.postgresql import UUID, JSONB
from sqlalchemy.orm import relationship

from app.core.database import Base


def utc_now():
    return datetime.now(timezone.utc)


class TestCase(Base):
    """
    SQLAlchemy ORM Model representing a structured QA / Test Case
    generated from Ada's functional requirements for a Project.
    """
    __tablename__ = "test_cases"
    __test__ = False

    id = Column(
        Uuid(as_uuid=True).with_variant(UUID(as_uuid=True), "postgresql"),
        primary_key=True,
        default=uuid.uuid4,
        index=True
    )
    project_id = Column(
        Uuid(as_uuid=True).with_variant(UUID(as_uuid=True), "postgresql"),
        ForeignKey("projects.id", ondelete="CASCADE"),
        nullable=False,
        index=True
    )
    requirement_id = Column(String(100), nullable=True, index=True)
    test_case_id = Column(String(50), nullable=False, index=True)  # e.g., TC-001
    title = Column(String(255), nullable=True)
    scenario = Column(Text, nullable=False)
    preconditions = Column(Text, nullable=True)
    steps = Column(
        JSON().with_variant(JSONB, "postgresql"),
        nullable=False,
        default=list
    )
    test_data = Column(Text, nullable=True)
    expected_result = Column(Text, nullable=False)
    priority = Column(String(20), nullable=False, default="medium")  # high, medium, low
    test_type = Column(String(50), nullable=False, default="functional")  # functional, negative, validation, boundary, security
    created_at = Column(DateTime(timezone=True), nullable=False, default=utc_now)

    # Relationship
    project = relationship("Project", back_populates="test_cases")

    def __repr__(self):
        return f"<TestCase(id={self.id}, tc_id='{self.test_case_id}', priority='{self.priority}', type='{self.test_type}')>"
