import uuid
from datetime import datetime, timezone
from sqlalchemy import Column, String, Text, DateTime, Uuid
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship

from app.core.database import Base


def utc_now():
    return datetime.now(timezone.utc)


class Project(Base):
    """
    SQLAlchemy ORM Model representing an IntelliDevX Project.
    """
    __tablename__ = "projects"

    id = Column(
        Uuid(as_uuid=True).with_variant(UUID(as_uuid=True), "postgresql"),
        primary_key=True,
        default=uuid.uuid4,
        index=True
    )
    name = Column(String(255), nullable=False, index=True)
    description = Column(Text, nullable=True)
    target_users = Column(String(500), nullable=True)
    status = Column(String(50), nullable=False, default="draft", server_default="draft")
    created_at = Column(DateTime(timezone=True), nullable=False, default=utc_now)
    updated_at = Column(DateTime(timezone=True), nullable=False, default=utc_now, onupdate=utc_now)

    # Relationships
    requirements = relationship(
        "Requirement",
        back_populates="project",
        cascade="all, delete-orphan",
        passive_deletes=True,
        order_by="Requirement.created_at"
    )
    activities = relationship(
        "AgentActivity",
        back_populates="project",
        cascade="all, delete-orphan",
        passive_deletes=True,
        order_by="AgentActivity.created_at.desc()"
    )
    architecture = relationship(
        "Architecture",
        back_populates="project",
        uselist=False,
        cascade="all, delete-orphan",
        passive_deletes=True
    )
    database_schema = relationship(
        "DatabaseSchema",
        back_populates="project",
        uselist=False,
        cascade="all, delete-orphan",
        passive_deletes=True
    )
    api_specification = relationship(
        "ApiSpecification",
        back_populates="project",
        uselist=False,
        cascade="all, delete-orphan",
        passive_deletes=True
    )
    security_audit = relationship(
        "SecurityAudit",
        back_populates="project",
        uselist=False,
        cascade="all, delete-orphan",
        passive_deletes=True
    )
    project_plan = relationship(
        "ProjectPlan",
        back_populates="project",
        uselist=False,
        cascade="all, delete-orphan",
        passive_deletes=True
    )
    srs_document = relationship(
        "SrsDocument",
        back_populates="project",
        uselist=False,
        cascade="all, delete-orphan",
        passive_deletes=True
    )
    test_cases = relationship(
        "TestCase",
        back_populates="project",
        cascade="all, delete-orphan",
        passive_deletes=True,
        order_by="TestCase.created_at"
    )
    trace_links = relationship(
        "RequirementTraceLink",
        back_populates="project",
        cascade="all, delete-orphan",
        passive_deletes=True,
        order_by="RequirementTraceLink.created_at"
    )
    validation_records = relationship(
        "CrossArtifactValidationRecord",
        back_populates="project",
        cascade="all, delete-orphan",
        passive_deletes=True,
        order_by="CrossArtifactValidationRecord.created_at"
    )

    def __repr__(self):
        return f"<Project(id={self.id}, name='{self.name}', status='{self.status}')>"

