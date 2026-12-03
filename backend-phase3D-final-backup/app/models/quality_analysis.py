import uuid
from datetime import datetime, timezone
from sqlalchemy import Column, Numeric, DateTime, ForeignKey, Uuid, JSON, Text
from sqlalchemy.dialects.postgresql import UUID, JSONB
from sqlalchemy.orm import relationship

from app.core.database import Base


def utc_now():
    return datetime.now(timezone.utc)


class QualityAnalysis(Base):
    """
    SQLAlchemy ORM Model representing the Quality Analysis results for a Requirement.
    """
    __tablename__ = "quality_analyses"

    id = Column(
        Uuid(as_uuid=True).with_variant(UUID(as_uuid=True), "postgresql"),
        primary_key=True,
        default=uuid.uuid4,
        index=True
    )
    requirement_id = Column(
        Uuid(as_uuid=True).with_variant(UUID(as_uuid=True), "postgresql"),
        ForeignKey("requirements.id", ondelete="CASCADE"),
        nullable=False,
        unique=True,
        index=True
    )
    overall_score = Column(Numeric(5, 2), nullable=False)
    completeness_score = Column(Numeric(5, 2), nullable=False)
    clarity_score = Column(Numeric(5, 2), nullable=False)
    ambiguity_score = Column(Numeric(5, 2), nullable=False)
    issues = Column(
        JSON().with_variant(JSONB, "postgresql"),
        nullable=True,
        default=list
    )
    suggested_rewrite = Column(Text, nullable=True)
    analyzed_at = Column(DateTime(timezone=True), nullable=False, default=utc_now)

    # Relationships
    requirement = relationship("Requirement", back_populates="quality_analysis")

    def __repr__(self):
        return f"<QualityAnalysis(id={self.id}, requirement_id={self.requirement_id}, overall_score={self.overall_score})>"
