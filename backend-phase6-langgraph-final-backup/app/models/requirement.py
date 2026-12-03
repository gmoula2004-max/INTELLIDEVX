import uuid
from datetime import datetime, timezone
from sqlalchemy import Column, String, Text, DateTime, ForeignKey, Uuid
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship

from app.core.database import Base


def utc_now():
    return datetime.now(timezone.utc)


class Requirement(Base):
    """
    SQLAlchemy ORM Model representing a Requirement associated with a Project.
    """
    __tablename__ = "requirements"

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
    text = Column(Text, nullable=False)
    type = Column(String(50), nullable=False, index=True)  # functional, non_functional, user_story
    priority = Column(String(50), nullable=False, default="medium", server_default="medium")
    status = Column(String(50), nullable=False, default="draft", server_default="draft")
    source = Column(String(50), nullable=False, default="manual", server_default="manual")  # ada_real, manual
    created_at = Column(DateTime(timezone=True), nullable=False, default=utc_now)

    # Relationships
    project = relationship("Project", back_populates="requirements")
    quality_analysis = relationship(
        "QualityAnalysis",
        back_populates="requirement",
        uselist=False,
        cascade="all, delete-orphan",
        passive_deletes=True
    )

    def __repr__(self):
        return f"<Requirement(id={self.id}, project_id={self.project_id}, type='{self.type}', status='{self.status}')>"
