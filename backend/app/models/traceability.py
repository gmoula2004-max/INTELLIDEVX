import uuid
from datetime import datetime, timezone
from sqlalchemy import Column, String, Text, DateTime, Float, ForeignKey, Uuid, UniqueConstraint
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship

from app.core.database import Base


def utc_now():
    return datetime.now(timezone.utc)


class RequirementTraceLink(Base):
    """
    SQLAlchemy ORM Model representing an authoritative, database-persisted
    Requirement Traceability Link connecting a Requirement to downstream SDLC artifacts
    (Architecture, Database Tables, API Endpoints, Security Controls, Test Cases, Tasks, SRS).
    """
    __tablename__ = "requirement_trace_links"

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
    source_artifact_type = Column(String(50), nullable=False, default="requirement", index=True)
    source_artifact_id = Column(String(100), nullable=False, index=True)
    source_artifact_name = Column(String(255), nullable=True)

    target_artifact_type = Column(String(50), nullable=False, index=True)
    target_artifact_id = Column(String(100), nullable=False, index=True)
    target_artifact_name = Column(String(255), nullable=True)

    relationship_type = Column(String(50), nullable=False, default="implements", index=True)
    similarity_score = Column(Float, nullable=False, default=0.0)
    evidence = Column(Text, nullable=True)
    validation_status = Column(String(20), nullable=False, default="VALID", index=True)  # VALID, WARNING, ERROR, ORPHAN

    created_at = Column(DateTime(timezone=True), nullable=False, default=utc_now)
    updated_at = Column(DateTime(timezone=True), nullable=False, default=utc_now, onupdate=utc_now)

    # Relationships
    project = relationship("Project", back_populates="trace_links")

    __table_args__ = (
        UniqueConstraint(
            "project_id",
            "source_artifact_type",
            "source_artifact_id",
            "target_artifact_type",
            "target_artifact_id",
            name="uq_project_trace_link"
        ),
    )

    def __repr__(self):
        return (
            f"<RequirementTraceLink(id={self.id}, "
            f"src={self.source_artifact_type}:{self.source_artifact_id}, "
            f"tgt={self.target_artifact_type}:{self.target_artifact_id}, "
            f"status='{self.validation_status}', score={self.similarity_score})>"
        )


class CrossArtifactValidationRecord(Base):
    """
    SQLAlchemy ORM Model representing an individual cross-artifact validation finding
    evaluating consistency, coverage, and contradictions across the project lifecycle.
    """
    __tablename__ = "cross_artifact_validation_records"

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
    rule_id = Column(String(50), nullable=False, index=True)
    rule_name = Column(String(100), nullable=False)
    source_artifact_type = Column(String(50), nullable=False, index=True)
    source_artifact_id = Column(String(100), nullable=False, index=True)
    target_artifact_type = Column(String(50), nullable=True, index=True)
    target_artifact_id = Column(String(100), nullable=True, index=True)

    status = Column(String(20), nullable=False, index=True)  # VALID, WARNING, ERROR, ORPHAN
    reason = Column(Text, nullable=False)
    evidence = Column(Text, nullable=True)

    created_at = Column(DateTime(timezone=True), nullable=False, default=utc_now)

    # Relationships
    project = relationship("Project", back_populates="validation_records")

    def __repr__(self):
        return (
            f"<CrossArtifactValidationRecord(id={self.id}, rule='{self.rule_id}', "
            f"status='{self.status}', src='{self.source_artifact_id}')>"
        )
