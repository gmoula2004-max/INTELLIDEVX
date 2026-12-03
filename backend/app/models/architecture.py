import uuid
from datetime import datetime, timezone
from sqlalchemy import Column, String, Text, DateTime, ForeignKey, Uuid, JSON
from sqlalchemy.dialects.postgresql import UUID, JSONB
from sqlalchemy.orm import relationship

from app.core.database import Base


def utc_now():
    return datetime.now(timezone.utc)


class Architecture(Base):
    """
    SQLAlchemy ORM Model representing an Enterprise Software Architecture Blueprint
    synthesized by Atlas (Software Architect Agent) for a Project.
    """
    __tablename__ = "architectures"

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
    architecture_style = Column(String(100), nullable=False)
    architecture_pattern = Column(String(100), nullable=False)
    components = Column(
        JSON().with_variant(JSONB, "postgresql"),
        nullable=False,
        default=list
    )
    services = Column(
        JSON().with_variant(JSONB, "postgresql"),
        nullable=False,
        default=list
    )
    frontend = Column(
        JSON().with_variant(JSONB, "postgresql"),
        nullable=False,
        default=dict
    )
    backend = Column(
        JSON().with_variant(JSONB, "postgresql"),
        nullable=False,
        default=dict
    )
    database = Column(
        JSON().with_variant(JSONB, "postgresql"),
        nullable=False,
        default=dict
    )
    external_integrations = Column(
        JSON().with_variant(JSONB, "postgresql"),
        nullable=False,
        default=list
    )
    technology_recommendations = Column(
        JSON().with_variant(JSONB, "postgresql"),
        nullable=False,
        default=list
    )
    security_considerations = Column(
        JSON().with_variant(JSONB, "postgresql"),
        nullable=False,
        default=list
    )
    scalability_considerations = Column(
        JSON().with_variant(JSONB, "postgresql"),
        nullable=False,
        default=list
    )
    data_flow = Column(
        JSON().with_variant(JSONB, "postgresql"),
        nullable=False,
        default=list
    )
    architecture_summary = Column(Text, nullable=False)
    created_at = Column(DateTime(timezone=True), nullable=False, default=utc_now)
    updated_at = Column(DateTime(timezone=True), nullable=False, default=utc_now, onupdate=utc_now)

    # Relationships
    project = relationship("Project", back_populates="architecture")

    def __repr__(self):
        return f"<Architecture(id={self.id}, project_id={self.project_id}, style='{self.architecture_style}', pattern='{self.architecture_pattern}')>"
