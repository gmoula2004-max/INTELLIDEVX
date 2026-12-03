import uuid
from datetime import datetime, timezone
from sqlalchemy import Column, String, Text, DateTime, ForeignKey, Uuid, JSON
from sqlalchemy.dialects.postgresql import UUID, JSONB
from sqlalchemy.orm import relationship

from app.core.database import Base


def utc_now():
    return datetime.now(timezone.utc)


class ApiSpecification(Base):
    """
    SQLAlchemy ORM Model representing the RESTful API Design Specification
    synthesized by Flux (API Design Engineer Agent) for a Project.
    """
    __tablename__ = "api_specifications"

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
    api_style = Column(String(50), nullable=False, default="REST")
    base_path = Column(String(255), nullable=False, default="/api")
    version = Column(String(50), nullable=False, default="v1")
    authentication = Column(
        JSON().with_variant(JSONB, "postgresql"),
        nullable=False,
        default=dict
    )
    authorization = Column(
        JSON().with_variant(JSONB, "postgresql"),
        nullable=False,
        default=dict
    )
    endpoints = Column(
        JSON().with_variant(JSONB, "postgresql"),
        nullable=False,
        default=list
    )
    request_schemas = Column(
        JSON().with_variant(JSONB, "postgresql"),
        nullable=False,
        default=list
    )
    response_schemas = Column(
        JSON().with_variant(JSONB, "postgresql"),
        nullable=False,
        default=list
    )
    error_responses = Column(
        JSON().with_variant(JSONB, "postgresql"),
        nullable=False,
        default=list
    )
    security_considerations = Column(
        JSON().with_variant(JSONB, "postgresql"),
        nullable=False,
        default=list
    )
    api_summary = Column(Text, nullable=False)
    created_at = Column(DateTime(timezone=True), nullable=False, default=utc_now)
    updated_at = Column(DateTime(timezone=True), nullable=False, default=utc_now, onupdate=utc_now)

    # Relationships
    project = relationship("Project", back_populates="api_specification")

    def __repr__(self):
        return f"<ApiSpecification(id={self.id}, project_id={self.project_id}, api_style='{self.api_style}', version='{self.version}')>"
