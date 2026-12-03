import uuid
from datetime import datetime, timezone
from sqlalchemy import Column, String, Text, DateTime, ForeignKey, Uuid, JSON, Numeric
from sqlalchemy.dialects.postgresql import UUID, JSONB
from sqlalchemy.orm import relationship

from app.core.database import Base


def utc_now():
    return datetime.now(timezone.utc)


class AgentActivity(Base):
    """
    SQLAlchemy ORM Model representing an audit log entry for an Agent execution.
    """
    __tablename__ = "agent_activities"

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
    agent_name = Column(String(50), nullable=False, index=True)
    task = Column(String(255), nullable=False)
    status = Column(String(50), nullable=False, default="completed")  # started, completed, failed
    input_data = Column(JSON().with_variant(JSONB, "postgresql"), nullable=True)
    output_data = Column(JSON().with_variant(JSONB, "postgresql"), nullable=True)
    start_time = Column(DateTime(timezone=True), nullable=False, default=utc_now)
    end_time = Column(DateTime(timezone=True), nullable=True)
    duration_ms = Column(Numeric(10, 2), nullable=True)
    model = Column(String(100), nullable=True)
    source = Column(String(50), nullable=False, default="real_llm")  # real_llm, real_nlp, real_ml, simulated
    confidence = Column(Numeric(5, 2), nullable=True)
    error = Column(Text, nullable=True)
    workflow_run_id = Column(String(100), nullable=True)
    created_at = Column(DateTime(timezone=True), nullable=False, default=utc_now)

    # Relationships
    project = relationship("Project", back_populates="activities")

    def __repr__(self):
        return f"<AgentActivity(id={self.id}, agent='{self.agent_name}', status='{self.status}')>"
