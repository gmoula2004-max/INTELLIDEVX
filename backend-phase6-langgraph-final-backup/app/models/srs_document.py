import uuid
from datetime import datetime, timezone
from sqlalchemy import Column, String, Text, DateTime, ForeignKey, Uuid, JSON
from sqlalchemy.dialects.postgresql import UUID, JSONB
from sqlalchemy.orm import relationship

from app.core.database import Base


def utc_now():
    return datetime.now(timezone.utc)


class SrsDocument(Base):
    """
    SQLAlchemy ORM Model representing the Software Requirements Specification (SRS)
    synthesized by Scribe (Principal Documentation & SRS Engineer) for a Project.
    """
    __tablename__ = "srs_documents"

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
        unique=True,
        index=True
    )
    document_title = Column(String(255), nullable=False)
    document_version = Column(String(50), nullable=False, default="1.0.0")
    document_status = Column(String(50), nullable=False, default="draft")
    executive_summary = Column(Text, nullable=False)
    sections = Column(
        JSON().with_variant(JSONB, "postgresql"),
        nullable=False,
        default=list
    )
    functional_requirements = Column(
        JSON().with_variant(JSONB, "postgresql"),
        nullable=False,
        default=list
    )
    non_functional_requirements = Column(
        JSON().with_variant(JSONB, "postgresql"),
        nullable=False,
        default=list
    )
    stakeholder_summary = Column(
        JSON().with_variant(JSONB, "postgresql"),
        nullable=False,
        default=list
    )
    architecture_summary = Column(
        JSON().with_variant(JSONB, "postgresql"),
        nullable=False,
        default=dict
    )
    database_summary = Column(
        JSON().with_variant(JSONB, "postgresql"),
        nullable=False,
        default=dict
    )
    api_summary = Column(
        JSON().with_variant(JSONB, "postgresql"),
        nullable=False,
        default=dict
    )
    security_summary = Column(
        JSON().with_variant(JSONB, "postgresql"),
        nullable=False,
        default=dict
    )
    project_plan_summary = Column(
        JSON().with_variant(JSONB, "postgresql"),
        nullable=False,
        default=dict
    )
    requirement_traceability = Column(
        JSON().with_variant(JSONB, "postgresql"),
        nullable=False,
        default=list
    )
    assumptions = Column(
        JSON().with_variant(JSONB, "postgresql"),
        nullable=False,
        default=list
    )
    glossary = Column(
        JSON().with_variant(JSONB, "postgresql"),
        nullable=False,
        default=list
    )
    references = Column(
        JSON().with_variant(JSONB, "postgresql"),
        nullable=False,
        default=list
    )
    document_markdown = Column(Text, nullable=False)
    created_at = Column(DateTime(timezone=True), nullable=False, default=utc_now)
    updated_at = Column(DateTime(timezone=True), nullable=False, default=utc_now, onupdate=utc_now)

    # Relationships
    project = relationship("Project", back_populates="srs_document")

    def __repr__(self):
        return f"<SrsDocument(id={self.id}, project_id={self.project_id}, title='{self.document_title}', version='{self.document_version}')>"
