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
from app.models.quality_analysis import QualityAnalysis
from app.models.architecture import Architecture
from app.models.agent_activity import AgentActivity
from app.schemas.agent import AgentResult

logger = logging.getLogger(__name__)


def utc_now() -> datetime:
    return datetime.now(timezone.utc)


def upsert_architecture(
    db: Session,
    project_id: UUID,
    output_data: Dict[str, Any]
) -> Architecture:
    """
    Atomically upsert Architecture record using ON CONFLICT DO UPDATE on project_id.
    Supports PostgreSQL (pg_insert) and SQLite (sqlite_insert) dialects.
    Falls back to safe query-then-update logic if another dialect is used.
    """
    bind = db.get_bind()
    dialect_name = bind.dialect.name if bind else ""
    now = utc_now()

    values = {
        "project_id": project_id,
        "architecture_style": output_data["architecture_style"],
        "architecture_pattern": output_data["architecture_pattern"],
        "components": output_data.get("components", []),
        "services": output_data.get("services", []),
        "frontend": output_data.get("frontend", {}),
        "backend": output_data.get("backend", {}),
        "database": output_data.get("database", {}),
        "external_integrations": output_data.get("external_integrations", []),
        "technology_recommendations": output_data.get("technology_recommendations", {}),
        "security_considerations": output_data.get("security_considerations", []),
        "scalability_considerations": output_data.get("scalability_considerations", []),
        "data_flow": output_data.get("data_flow", []),
        "architecture_summary": output_data["architecture_summary"],
        "updated_at": now
    }

    update_set = {
        "architecture_style": output_data["architecture_style"],
        "architecture_pattern": output_data["architecture_pattern"],
        "components": output_data.get("components", []),
        "services": output_data.get("services", []),
        "frontend": output_data.get("frontend", {}),
        "backend": output_data.get("backend", {}),
        "database": output_data.get("database", {}),
        "external_integrations": output_data.get("external_integrations", []),
        "technology_recommendations": output_data.get("technology_recommendations", {}),
        "security_considerations": output_data.get("security_considerations", []),
        "scalability_considerations": output_data.get("scalability_considerations", []),
        "data_flow": output_data.get("data_flow", []),
        "architecture_summary": output_data["architecture_summary"],
        "updated_at": now
    }

    if dialect_name == "postgresql":
        from sqlalchemy.dialects.postgresql import insert as pg_insert
        stmt = pg_insert(Architecture).values(id=uuid.uuid4(), created_at=now, **values)
        stmt = stmt.on_conflict_do_update(
            index_elements=["project_id"],
            set_=update_set
        )
        db.execute(stmt)
    elif dialect_name == "sqlite":
        from sqlalchemy.dialects.sqlite import insert as sqlite_insert
        stmt = sqlite_insert(Architecture).values(id=uuid.uuid4(), created_at=now, **values)
        stmt = stmt.on_conflict_do_update(
            index_elements=["project_id"],
            set_=update_set
        )
        db.execute(stmt)
    else:
        existing = db.query(Architecture).filter(Architecture.project_id == project_id).first()
        if existing:
            for k, v in update_set.items():
                setattr(existing, k, v)
        else:
            db.add(Architecture(id=uuid.uuid4(), created_at=now, **values))

    db.flush()
    arch = db.query(Architecture).filter(Architecture.project_id == project_id).first()
    return arch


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
    record is created and committed so that the execution is never lost.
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
                agent_name="atlas",
                task="architecture_generation",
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
        logger.error(f"Failed to record Atlas failure activity in primary session: {exc}", exc_info=True)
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
                        agent_name="atlas",
                        task="architecture_generation",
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
            logger.error(f"Failed to record Atlas failure activity in fallback SessionLocal: {iso_exc}", exc_info=True)


def execute_atlas_for_project(
    project_id: UUID,
    db: Session
) -> AgentResult:
    """
    Executes Atlas (Software Architect Agent) for a project.

    Pipeline: Ada -> Iris -> Atlas.

    Validations:
    1. Project exists (404).
    2. Ada requirements exist (400).
    3. Iris quality analyses exist (400).

    Persistence:
    - Atomically upsert Architecture linked to project_id.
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
            detail=f"Project '{project.name}' has no requirements. Run Ada first before generating architecture."
        )

    # 3. Validate Iris quality analyses
    quality_analyses = (
        db.query(QualityAnalysis)
        .join(Requirement, QualityAnalysis.requirement_id == Requirement.id)
        .filter(Requirement.project_id == project_id)
        .all()
    )
    if not quality_analyses:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Project '{project.name}' has unanalyzed requirements. Run Iris first before generating architecture."
        )

    # 4. Record AgentActivity (status="started")
    input_data = {
        "project_name": project.name,
        "requirement_count": len(requirements),
        "quality_analysis_count": len(quality_analyses)
    }
    activity = AgentActivity(
        id=activity_id,
        project_id=project.id,
        agent_name="atlas",
        task="architecture_generation",
        status="started",
        input_data=input_data,
        start_time=start_dt,
        source="real_llm"
    )
    db.add(activity)
    db.commit()

    atlas_agent = agent_registry.get("atlas")
    last_model_used = atlas_agent.client.model_name

    # Prepare input context for Atlas
    reqs_payload = [
        {"type": r.type, "priority": r.priority, "text": r.text}
        for r in requirements
    ]
    qa_payload = [
        {"overall_score": qa.overall_score, "issues": qa.issues or []}
        for qa in quality_analyses
    ]

    context = {
        "project_name": project.name,
        "description": project.description or "",
        "target_users": project.target_users,
        "requirements": reqs_payload,
        "quality_analyses": qa_payload
    }

    try:
        agent_res: AgentResult = atlas_agent.run(context)
        last_model_used = agent_res.model or last_model_used
        last_source_used = agent_res.source or "real_llm"

        if not agent_res.success or not agent_res.output:
            record_failed_activity(
                project_id=project_id,
                activity_id=activity_id,
                error_message=agent_res.error or "Atlas returned unsuccessful result.",
                start_time=start_time,
                start_dt=start_dt,
                input_data=input_data,
                model=last_model_used,
                db_session=db
            )
            return agent_res

        out = agent_res.output

        # Atomically upsert Architecture row
        upsert_architecture(db=db, project_id=project_id, output_data=out)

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
                agent_name="atlas",
                task="architecture_generation",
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
            agent="atlas",
            source=last_source_used,
            model=last_model_used,
            output=out,
            error=None,
            duration_ms=duration_ms
        )

    except Exception as exc:
        db.rollback()
        logger.error(f"Error during Atlas execution for project {project_id}: {exc}", exc_info=True)
        record_failed_activity(
            project_id=project_id,
            activity_id=activity_id,
            error_message=f"Atlas database persistence failed: {str(exc)}",
            start_time=start_time,
            start_dt=start_dt,
            input_data=input_data,
            model=last_model_used,
            db_session=db
        )
        duration_ms = round((time.time() - start_time) * 1000, 2)
        return AgentResult(
            success=False,
            agent="atlas",
            source="real_llm",
            model=last_model_used,
            output=None,
            error=f"Atlas execution failed: {str(exc)}",
            duration_ms=duration_ms
        )


def get_architecture_for_project(project_id: UUID, db: Session) -> Architecture:
    """
    Retrieve the architecture specification for a project.
    Raises 404 if project or architecture does not exist.
    """
    project = db.query(Project).filter(Project.id == project_id).first()
    if not project:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Project with ID '{project_id}' not found."
        )

    arch = db.query(Architecture).filter(Architecture.project_id == project_id).first()
    if not arch:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"No architecture found for project '{project.name}'. Run Atlas first."
        )

    return arch
