import uuid
from datetime import datetime, timezone
from sqlalchemy import Column, String, Text, Integer, DateTime, ForeignKey, Uuid, JSON
from sqlalchemy.dialects.postgresql import UUID, JSONB
from sqlalchemy.orm import relationship

from app.core.database import Base


def utc_now():
    return datetime.now(timezone.utc)


class ProjectPlan(Base):
    """
    SQLAlchemy ORM Model representing the Agile Delivery Roadmap & Project Plan
    synthesized by Orion (Principal Project Manager Agent) for a Project.
    """
    __tablename__ = "project_plans"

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
    methodology = Column(String(50), nullable=False, default="Agile Scrum")
    roadmap_summary = Column(Text, nullable=False)
    project_duration = Column(String(100), nullable=False, default="8 weeks")
    team_size = Column(Integer, nullable=False, default=5)
    team_roles = Column(
        JSON().with_variant(JSONB, "postgresql"),
        nullable=False,
        default=list
    )
    milestones = Column(
        JSON().with_variant(JSONB, "postgresql"),
        nullable=False,
        default=list
    )
    epics = Column(
        JSON().with_variant(JSONB, "postgresql"),
        nullable=False,
        default=list
    )
    work_breakdown_structure = Column(
        JSON().with_variant(JSONB, "postgresql"),
        nullable=False,
        default=list
    )
    sprints = Column(
        JSON().with_variant(JSONB, "postgresql"),
        nullable=False,
        default=list
    )
    dependencies = Column(
        JSON().with_variant(JSONB, "postgresql"),
        nullable=False,
        default=list
    )
    risks = Column(
        JSON().with_variant(JSONB, "postgresql"),
        nullable=False,
        default=list
    )
    assumptions = Column(
        JSON().with_variant(JSONB, "postgresql"),
        nullable=False,
        default=list
    )
    delivery_metrics = Column(
        JSON().with_variant(JSONB, "postgresql"),
        nullable=False,
        default=dict
    )
    project_summary = Column(Text, nullable=False)
    created_at = Column(DateTime(timezone=True), nullable=False, default=utc_now)
    updated_at = Column(DateTime(timezone=True), nullable=False, default=utc_now, onupdate=utc_now)

    # Relationships
    project = relationship("Project", back_populates="project_plan")

    def __repr__(self):
        return f"<ProjectPlan(id={self.id}, project_id={self.project_id}, methodology='{self.methodology}', duration='{self.project_duration}')>"
