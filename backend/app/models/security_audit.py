import uuid
from datetime import datetime, timezone
from sqlalchemy import Column, String, Text, Float, DateTime, ForeignKey, Uuid, JSON
from sqlalchemy.dialects.postgresql import UUID, JSONB
from sqlalchemy.orm import relationship

from app.core.database import Base


def utc_now():
    return datetime.now(timezone.utc)


class SecurityAudit(Base):
    """
    SQLAlchemy ORM Model representing the Security Review & Threat Audit
    synthesized by Sentinel (Principal Security Reviewer Agent) for a Project.
    """
    __tablename__ = "security_audits"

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
    security_score = Column(Float, nullable=False, default=0.0)
    risk_level = Column(String(30), nullable=False, default="medium")
    threat_model = Column(
        JSON().with_variant(JSONB, "postgresql"),
        nullable=False,
        default=list
    )
    authentication_review = Column(
        JSON().with_variant(JSONB, "postgresql"),
        nullable=False,
        default=dict
    )
    authorization_review = Column(
        JSON().with_variant(JSONB, "postgresql"),
        nullable=False,
        default=dict
    )
    api_security_findings = Column(
        JSON().with_variant(JSONB, "postgresql"),
        nullable=False,
        default=list
    )
    database_security_findings = Column(
        JSON().with_variant(JSONB, "postgresql"),
        nullable=False,
        default=list
    )
    data_protection_findings = Column(
        JSON().with_variant(JSONB, "postgresql"),
        nullable=False,
        default=list
    )
    vulnerabilities = Column(
        JSON().with_variant(JSONB, "postgresql"),
        nullable=False,
        default=list
    )
    recommendations = Column(
        JSON().with_variant(JSONB, "postgresql"),
        nullable=False,
        default=list
    )
    compliance_considerations = Column(
        JSON().with_variant(JSONB, "postgresql"),
        nullable=False,
        default=list
    )
    security_summary = Column(Text, nullable=False)
    created_at = Column(DateTime(timezone=True), nullable=False, default=utc_now)
    updated_at = Column(DateTime(timezone=True), nullable=False, default=utc_now, onupdate=utc_now)

    # Relationships
    project = relationship("Project", back_populates="security_audit")

    def __repr__(self):
        return f"<SecurityAudit(id={self.id}, project_id={self.project_id}, score={self.security_score}, risk='{self.risk_level}')>"
