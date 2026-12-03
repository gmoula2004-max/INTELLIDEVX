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
from app.models.agent_activity import AgentActivity
from app.schemas.agent import AgentResult

logger = logging.getLogger(__name__)


def utc_now() -> datetime:
    return datetime.now(timezone.utc)


def upsert_api_specification(
    db: Session,
    project_id: UUID,
    output_data: Dict[str, Any]
) -> ApiSpecification:
    """
    Atomically upsert ApiSpecification record using ON CONFLICT DO UPDATE on project_id.
    Supports PostgreSQL (pg_insert) and SQLite (sqlite_insert) dialects.
    Falls back to safe query-then-update logic if another dialect is used.
    """
    bind = db.get_bind()
    dialect_name = bind.dialect.name if bind else ""
    now = utc_now()

    values = {
        "project_id": project_id,
        "api_style": output_data.get("api_style", "REST"),
        "base_path": output_data.get("base_path", "/api"),
        "version": output_data.get("version", "v1"),
        "authentication": output_data.get("authentication", {}),
        "authorization": output_data.get("authorization", {}),
        "endpoints": output_data.get("endpoints", []),
        "request_schemas": output_data.get("request_schemas", []),
        "response_schemas": output_data.get("response_schemas", []),
        "error_responses": output_data.get("error_responses", []),
        "security_considerations": output_data.get("security_considerations", []),
        "api_summary": output_data["api_summary"],
        "updated_at": now
    }

    update_set = {
        "api_style": output_data.get("api_style", "REST"),
        "base_path": output_data.get("base_path", "/api"),
        "version": output_data.get("version", "v1"),
        "authentication": output_data.get("authentication", {}),
        "authorization": output_data.get("authorization", {}),
        "endpoints": output_data.get("endpoints", []),
        "request_schemas": output_data.get("request_schemas", []),
        "response_schemas": output_data.get("response_schemas", []),
        "error_responses": output_data.get("error_responses", []),
        "security_considerations": output_data.get("security_considerations", []),
        "api_summary": output_data["api_summary"],
        "updated_at": now
    }

    if dialect_name == "postgresql":
        from sqlalchemy.dialects.postgresql import insert as pg_insert
        stmt = pg_insert(ApiSpecification).values(id=uuid.uuid4(), created_at=now, **values)
        stmt = stmt.on_conflict_do_update(
            index_elements=["project_id"],
            set_=update_set
        )
        db.execute(stmt)
    elif dialect_name == "sqlite":
        from sqlalchemy.dialects.sqlite import insert as sqlite_insert
        stmt = sqlite_insert(ApiSpecification).values(id=uuid.uuid4(), created_at=now, **values)
        stmt = stmt.on_conflict_do_update(
            index_elements=["project_id"],
            set_=update_set
        )
        db.execute(stmt)
    else:
        existing = db.query(ApiSpecification).filter(ApiSpecification.project_id == project_id).first()
        if existing:
            for k, v in update_set.items():
                setattr(existing, k, v)
        else:
            db.add(ApiSpecification(id=uuid.uuid4(), created_at=now, **values))

    db.flush()
    spec = db.query(ApiSpecification).filter(ApiSpecification.project_id == project_id).first()
    return spec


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
                agent_name="flux",
                task="api_design",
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
        logger.error(f"Failed to record Flux failure activity in primary session: {exc}", exc_info=True)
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
                        agent_name="flux",
                        task="api_design",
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
            logger.error(f"Failed to record Flux failure activity in fallback SessionLocal: {iso_exc}", exc_info=True)


def execute_flux_for_project(
    project_id: UUID,
    db: Session
) -> AgentResult:
    """
    Executes Flux (API Design Engineer Agent) for a project.

    Pipeline: Ada -> Iris -> Atlas -> Nova -> Flux.

    Validations:
    1. Project exists (404).
    2. Ada requirements exist (400).
    3. Atlas architecture exists (400).
    4. Nova database schema exists (400).

    Persistence:
    - Atomically upsert ApiSpecification linked to project_id.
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
            detail="Ada requirements must exist before running Flux."
        )

    # 3. Validate Atlas architecture
    architecture = db.query(Architecture).filter(Architecture.project_id == project_id).first()
    if not architecture:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Atlas architecture must exist before running Flux."
        )

    # 4. Validate Nova database schema
    database_schema = db.query(DatabaseSchema).filter(DatabaseSchema.project_id == project_id).first()
    if not database_schema:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Nova database schema must exist before running Flux."
        )

    # 5. Record AgentActivity (status="started")
    input_data = {
        "project_name": project.name,
        "requirement_count": len(requirements),
        "architecture_style": architecture.architecture_style,
        "table_count": len(database_schema.tables) if database_schema.tables else 0
    }
    activity = AgentActivity(
        id=activity_id,
        project_id=project.id,
        agent_name="flux",
        task="api_design",
        status="started",
        input_data=input_data,
        start_time=start_dt,
        source="real_llm"
    )
    db.add(activity)
    db.commit()

    flux_agent = agent_registry.get("flux")
    last_model_used = flux_agent.client.model_name

    # Prepare input context for Flux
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

    context = {
        "project_name": project.name,
        "description": project.description or "",
        "target_users": project.target_users,
        "requirements": reqs_payload,
        "architecture": arch_payload,
        "database_schema": db_payload
    }

    try:
        agent_res: AgentResult = flux_agent.run(context)
        last_model_used = agent_res.model or last_model_used
        last_source_used = agent_res.source or "real_llm"

        if not agent_res.success or not agent_res.output:
            record_failed_activity(
                project_id=project_id,
                activity_id=activity_id,
                error_message=agent_res.error or "Flux returned unsuccessful result.",
                start_time=start_time,
                start_dt=start_dt,
                input_data=input_data,
                model=last_model_used,
                db_session=db
            )
            return agent_res

        out = agent_res.output

        # Atomically upsert ApiSpecification row
        upsert_api_specification(db=db, project_id=project_id, output_data=out)

        end_dt = utc_now()
        duration_ms = round((time.time() - start_time) * 1000, 2)

        # Update AgentActivity (status="completed")
        current_activity = db.query(AgentActivity).filter(AgentActivity.id == activity_id).first()
        if current_activity:
            current_activity.status = "completed"
            current_activity.output_data = out
            current_activity.end_time = end_dt
            current_activity.duration_ms = duration_ms
            current_activity.model = last_model_used
            current_activity.source = last_source_used
            current_activity.error = None
        else:
            current_activity = AgentActivity(
                id=activity_id,
                project_id=project_id,
                agent_name="flux",
                task="api_design",
                status="completed",
                input_data=input_data,
                output_data=out,
                start_time=start_dt,
                end_time=end_dt,
                duration_ms=duration_ms,
                model=last_model_used,
                source=last_source_used,
                error=None
            )
            db.add(current_activity)

        db.commit()

        return AgentResult(
            success=True,
            agent="flux",
            source=last_source_used,
            model=last_model_used,
            output=out,
            error=None,
            duration_ms=duration_ms
        )

    except Exception as exc:
        db.rollback()
        logger.error(f"Error during Flux execution for project {project_id}: {exc}", exc_info=True)
        record_failed_activity(
            project_id=project_id,
            activity_id=activity_id,
            error_message=f"Flux database persistence failed: {str(exc)}",
            start_time=start_time,
            start_dt=start_dt,
            input_data=input_data,
            model=last_model_used,
            db_session=db
        )
        duration_ms = round((time.time() - start_time) * 1000, 2)
        return AgentResult(
            success=False,
            agent="flux",
            source="real_llm",
            model=last_model_used,
            output=None,
            error=f"Flux execution failed: {str(exc)}",
            duration_ms=duration_ms
        )


def get_api_specification_for_project(project_id: UUID, db: Session) -> ApiSpecification:
    """
    Retrieve the API specification for a project.
    Raises 404 if project or API specification does not exist.
    """
    project = db.query(Project).filter(Project.id == project_id).first()
    if not project:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Project with ID '{project_id}' not found."
        )

    spec = db.query(ApiSpecification).filter(ApiSpecification.project_id == project_id).first()
    if not spec:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"No API specification found for project '{project.name}'. Run Flux first."
        )

    return spec
