import logging
import time
import uuid
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional
from uuid import UUID
from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.agents.registry import agent_registry
from app.models.project import Project
from app.models.requirement import Requirement
from app.models.architecture import Architecture
from app.models.database_schema import DatabaseSchema
from app.models.api_specification import ApiSpecification
from app.models.security_audit import SecurityAudit
from app.models.agent_activity import AgentActivity
from app.core.config import settings
from app.schemas.agent import AgentResult

logger = logging.getLogger(__name__)


def utc_now() -> datetime:
    return datetime.now(timezone.utc)


def upsert_security_audit(
    db: Session,
    project_id: UUID,
    output_data: Dict[str, Any]
) -> SecurityAudit:
    """
    Atomically upsert SecurityAudit record using ON CONFLICT DO UPDATE on project_id.
    Supports PostgreSQL (pg_insert) and SQLite (sqlite_insert) dialects.
    Falls back to safe query-then-update logic if another dialect is used.
    """
    bind = db.get_bind()
    dialect_name = bind.dialect.name if bind else ""
    now = utc_now()

    values = {
        "project_id": project_id,
        "security_score": float(output_data.get("security_score", 0.0)),
        "risk_level": str(output_data.get("risk_level", "medium")),
        "threat_model": output_data.get("threat_model", []),
        "authentication_review": output_data.get("authentication_review", {}),
        "authorization_review": output_data.get("authorization_review", {}),
        "api_security_findings": output_data.get("api_security_findings", []),
        "database_security_findings": output_data.get("database_security_findings", []),
        "data_protection_findings": output_data.get("data_protection_findings", []),
        "vulnerabilities": output_data.get("vulnerabilities", []),
        "recommendations": output_data.get("recommendations", []),
        "compliance_considerations": output_data.get("compliance_considerations", []),
        "security_summary": output_data["security_summary"],
        "updated_at": now
    }

    update_set = {
        "security_score": float(output_data.get("security_score", 0.0)),
        "risk_level": str(output_data.get("risk_level", "medium")),
        "threat_model": output_data.get("threat_model", []),
        "authentication_review": output_data.get("authentication_review", {}),
        "authorization_review": output_data.get("authorization_review", {}),
        "api_security_findings": output_data.get("api_security_findings", []),
        "database_security_findings": output_data.get("database_security_findings", []),
        "data_protection_findings": output_data.get("data_protection_findings", []),
        "vulnerabilities": output_data.get("vulnerabilities", []),
        "recommendations": output_data.get("recommendations", []),
        "compliance_considerations": output_data.get("compliance_considerations", []),
        "security_summary": output_data["security_summary"],
        "updated_at": now
    }

    if dialect_name == "postgresql":
        from sqlalchemy.dialects.postgresql import insert as pg_insert
        stmt = pg_insert(SecurityAudit).values(id=uuid.uuid4(), created_at=now, **values)
        stmt = stmt.on_conflict_do_update(
            index_elements=["project_id"],
            set_=update_set
        )
        db.execute(stmt)
    elif dialect_name == "sqlite":
        from sqlalchemy.dialects.sqlite import insert as sqlite_insert
        stmt = sqlite_insert(SecurityAudit).values(id=uuid.uuid4(), created_at=now, **values)
        stmt = stmt.on_conflict_do_update(
            index_elements=["project_id"],
            set_=update_set
        )
        db.execute(stmt)
    else:
        existing = db.query(SecurityAudit).filter(SecurityAudit.project_id == project_id).first()
        if existing:
            for k, v in update_set.items():
                setattr(existing, k, v)
        else:
            db.add(SecurityAudit(id=uuid.uuid4(), created_at=now, **values))

    db.flush()
    audit = db.query(SecurityAudit).filter(SecurityAudit.project_id == project_id).first()
    return audit


def record_failed_activity(
    project_id: UUID,
    activity_id: UUID,
    error_message: str,
    start_time: float,
    start_dt: datetime,
    input_data: dict,
    model: Optional[str],
    db_session: Session
) -> None:
    """
    Safely records or updates an AgentActivity with status='failed'.
    Ensures that if the activity record was rolled back, a new failed activity
    record is created and committed so that the execution audit log is preserved.
    """
    end_dt = utc_now()
    duration_ms = round((time.time() - start_time) * 1000, 2)

    try:
        db_session.rollback()
        existing = db_session.query(AgentActivity).filter(AgentActivity.id == activity_id).first()
        if existing:
            existing.status = "failed"
            existing.error = error_message
            existing.end_time = end_dt
            existing.duration_ms = duration_ms
            if model:
                existing.model = model
        else:
            failed_act = AgentActivity(
                id=activity_id,
                project_id=project_id,
                agent_name="sentinel",
                task="security_review",
                status="failed",
                input_data=input_data,
                start_time=start_dt,
                end_time=end_dt,
                duration_ms=duration_ms,
                model=model,
                source="real_llm",
                error=error_message
            )
            db_session.add(failed_act)
        db_session.commit()
    except Exception as exc:
        db_session.rollback()
        logger.error(f"Failed to record Sentinel failure activity in primary session: {exc}", exc_info=True)
        try:
            from app.core.database import SessionLocal
            with SessionLocal() as isolated_db:
                existing = isolated_db.query(AgentActivity).filter(AgentActivity.id == activity_id).first()
                if existing:
                    existing.status = "failed"
                    existing.error = error_message
                    existing.end_time = end_dt
                    existing.duration_ms = duration_ms
                    if model:
                        existing.model = model
                else:
                    failed_act = AgentActivity(
                        id=activity_id,
                        project_id=project_id,
                        agent_name="sentinel",
                        task="security_review",
                        status="failed",
                        input_data=input_data,
                        start_time=start_dt,
                        end_time=end_dt,
                        duration_ms=duration_ms,
                        model=model,
                        source="real_llm",
                        error=error_message
                    )
                    isolated_db.add(failed_act)
                isolated_db.commit()
        except Exception as iso_exc:
            logger.error(f"Failed to record Sentinel failure activity in fallback SessionLocal: {iso_exc}", exc_info=True)


def execute_sentinel_for_project(
    project_id: UUID,
    db: Session
) -> AgentResult:
    """
    Executes Sentinel (Principal Security Reviewer Agent) for a project.

    Pipeline: Ada -> Iris -> Atlas -> Nova -> Flux -> Sentinel.

    Validations:
    1. Project exists (404).
    2. Ada requirements exist (400).
    3. Atlas architecture exists (400).
    4. Nova database schema exists (400).
    5. Flux API specification exists (400).

    Persistence:
    - Atomically upsert SecurityAudit linked to project_id.
    - Full AgentActivity audit logging (started, completed, or failed).
    """
    start_time = time.time()
    start_dt = utc_now()
    activity_id = uuid.uuid4()

    # 1. Validate project existence
    project = db.query(Project).filter(Project.id == project_id).first()
    if not project:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Project with ID '{project_id}' not found."
        )

    # 2. Validate Ada requirements
    requirements = (
        db.query(Requirement)
        .filter(Requirement.project_id == project_id)
        .order_by(Requirement.created_at.asc())
        .all()
    )
    if not requirements:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Ada requirements must exist before running Sentinel. Please run Ada first."
        )

    # 3. Validate Atlas architecture
    architecture = db.query(Architecture).filter(Architecture.project_id == project_id).first()
    if not architecture:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Atlas architecture must exist before running Sentinel. Please run Atlas first."
        )

    # 4. Validate Nova database schema
    database_schema = db.query(DatabaseSchema).filter(DatabaseSchema.project_id == project_id).first()
    if not database_schema:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Nova database schema must exist before running Sentinel. Please run Nova first."
        )

    # 5. Validate Flux API specification
    api_specification = db.query(ApiSpecification).filter(ApiSpecification.project_id == project_id).first()
    if not api_specification:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Flux API specification must exist before running Sentinel. Please run Flux first."
        )

    # 6. Record AgentActivity (status="started")
    input_data = {
        "project_name": project.name,
        "requirement_count": len(requirements),
        "architecture_style": architecture.architecture_style,
        "table_count": len(database_schema.tables) if database_schema.tables else 0,
        "endpoint_count": len(api_specification.endpoints) if api_specification.endpoints else 0
    }
    activity = AgentActivity(
        id=activity_id,
        project_id=project.id,
        agent_name="sentinel",
        task="security_review",
        status="started",
        input_data=input_data,
        start_time=start_dt,
        model=settings.GEMINI_MODEL,
        source="real_llm"
    )
    db.add(activity)
    db.commit()

    sentinel_agent = agent_registry.get("sentinel")
    last_model_used = getattr(sentinel_agent, "client", None)
    model_name = sentinel_agent.client.model_name if hasattr(sentinel_agent, "client") and sentinel_agent.client else settings.GEMINI_MODEL

    # Prepare input context for Sentinel
    reqs_payload = [
        {"type": r.type, "priority": r.priority, "text": r.text}
        for r in requirements
    ]
    arch_payload = {
        "architecture_style": architecture.architecture_style,
        "architecture_pattern": architecture.architecture_pattern,
        "components": architecture.components,
        "backend": architecture.backend,
        "services": architecture.services,
        "database": architecture.database,
        "integrations": getattr(architecture, "external_integrations", getattr(architecture, "integrations", [])),
        "data_flow": architecture.data_flow,
        "security_considerations": architecture.security_considerations,
        "architecture_summary": architecture.architecture_summary
    }
    db_payload = {
        "database_type": database_schema.database_type,
        "tables": database_schema.tables,
        "relationships": database_schema.relationships,
        "indexes": database_schema.indexes,
        "constraints": database_schema.constraints,
        "normalization_notes": database_schema.normalization_notes,
        "schema_summary": database_schema.schema_summary
    }
    api_payload = {
        "api_style": api_specification.api_style,
        "base_path": api_specification.base_path,
        "version": api_specification.version,
        "authentication": api_specification.authentication,
        "authorization": api_specification.authorization,
        "endpoints": api_specification.endpoints,
        "request_schemas": api_specification.request_schemas,
        "response_schemas": api_specification.response_schemas,
        "error_responses": api_specification.error_responses,
        "security_considerations": api_specification.security_considerations,
        "api_summary": api_specification.api_summary
    }

    context = {
        "project_name": project.name,
        "description": project.description or "",
        "target_users": project.target_users,
        "requirements": reqs_payload,
        "architecture": arch_payload,
        "database_schema": db_payload,
        "api_specification": api_payload
    }

    try:
        agent_res: AgentResult = sentinel_agent.run(context)
        last_model_used_name = agent_res.model or model_name
        last_source_used = agent_res.source or "real_llm"

        if not agent_res.success or not agent_res.output:
            record_failed_activity(
                project_id=project_id,
                activity_id=activity_id,
                error_message=agent_res.error or "Sentinel returned unsuccessful result.",
                start_time=start_time,
                start_dt=start_dt,
                input_data=input_data,
                model=last_model_used_name,
                db_session=db
            )
            return agent_res

        out = agent_res.output

        # Atomically upsert SecurityAudit row
        upsert_security_audit(db=db, project_id=project_id, output_data=out)

        end_dt = utc_now()
        duration_ms = round((time.time() - start_time) * 1000, 2)

        # Update AgentActivity (status="completed")
        current_activity = db.query(AgentActivity).filter(AgentActivity.id == activity_id).first()
        if current_activity:
            current_activity.status = "completed"
            current_activity.output_data = out
            current_activity.end_time = end_dt
            current_activity.duration_ms = duration_ms
            current_activity.model = last_model_used_name
            current_activity.source = last_source_used
            current_activity.error = None
        else:
            current_activity = AgentActivity(
                id=activity_id,
                project_id=project_id,
                agent_name="sentinel",
                task="security_review",
                status="completed",
                input_data=input_data,
                output_data=out,
                start_time=start_dt,
                end_time=end_dt,
                duration_ms=duration_ms,
                model=last_model_used_name,
                source=last_source_used,
                error=None
            )
            db.add(current_activity)

        db.commit()

        return AgentResult(
            success=True,
            agent="sentinel",
            source=last_source_used,
            model=last_model_used_name,
            output=out,
            error=None,
            duration_ms=duration_ms
        )

    except Exception as exc:
        db.rollback()
        logger.error(f"Error during Sentinel execution for project {project_id}: {exc}", exc_info=True)
        record_failed_activity(
            project_id=project_id,
            activity_id=activity_id,
            error_message=f"Sentinel database persistence failed: {str(exc)}",
            start_time=start_time,
            start_dt=start_dt,
            input_data=input_data,
            model=model_name,
            db_session=db
        )
        duration_ms = round((time.time() - start_time) * 1000, 2)
        return AgentResult(
            success=False,
            agent="sentinel",
            source="real_llm",
            model=model_name,
            output=None,
            error=f"Sentinel execution failed: {str(exc)}",
            duration_ms=duration_ms
        )


def get_security_audit_for_project(project_id: UUID, db: Session) -> SecurityAudit:
    """
    Retrieve the Security Audit specification for a project.
    Raises 404 if project or Security Audit does not exist.
    """
    project = db.query(Project).filter(Project.id == project_id).first()
    if not project:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Project with ID '{project_id}' not found."
        )

    audit = db.query(SecurityAudit).filter(SecurityAudit.project_id == project_id).first()
    if not audit:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"No security audit found for project '{project.name}'. Run Sentinel first."
        )

    return audit
