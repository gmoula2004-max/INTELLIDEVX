import logging
import time
import uuid
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional
from uuid import UUID
from fastapi import HTTPException, status
from sqlalchemy.orm import Session, sessionmaker

from app.agents.registry import agent_registry
from app.models.project import Project
from app.models.requirement import Requirement
from app.models.quality_analysis import QualityAnalysis
from app.models.agent_activity import AgentActivity
from app.schemas.agent import AgentResult
from app.services.quality_gate import evaluate_quality_gate

logger = logging.getLogger(__name__)


def utc_now():
    return datetime.now(timezone.utc)


def upsert_quality_analysis(
    db: Session,
    requirement_id: UUID,
    overall_score: float,
    completeness_score: float,
    clarity_score: float,
    ambiguity_score: float,
    issues: list,
    suggested_rewrite: Optional[str],
    analyzed_at: datetime
) -> None:
    """
    Atomically upsert QualityAnalysis using ON CONFLICT DO UPDATE.
    Supports PostgreSQL (pg_insert) and SQLite (sqlite_insert) dialects.
    Falls back to safe query-then-update logic if another dialect is used.
    """
    bind = db.get_bind()
    dialect_name = bind.dialect.name if bind else ""

    values = {
        "requirement_id": requirement_id,
        "overall_score": overall_score,
        "completeness_score": completeness_score,
        "clarity_score": clarity_score,
        "ambiguity_score": ambiguity_score,
        "issues": issues,
        "suggested_rewrite": suggested_rewrite,
        "analyzed_at": analyzed_at
    }

    update_set = {
        "overall_score": overall_score,
        "completeness_score": completeness_score,
        "clarity_score": clarity_score,
        "ambiguity_score": ambiguity_score,
        "issues": issues,
        "suggested_rewrite": suggested_rewrite,
        "analyzed_at": analyzed_at
    }

    if dialect_name == "postgresql":
        from sqlalchemy.dialects.postgresql import insert as pg_insert
        stmt = pg_insert(QualityAnalysis).values(id=uuid.uuid4(), **values)
        stmt = stmt.on_conflict_do_update(
            index_elements=["requirement_id"],
            set_=update_set
        )
        db.execute(stmt)
    elif dialect_name == "sqlite":
        from sqlalchemy.dialects.sqlite import insert as sqlite_insert
        stmt = sqlite_insert(QualityAnalysis).values(id=uuid.uuid4(), **values)
        stmt = stmt.on_conflict_do_update(
            index_elements=["requirement_id"],
            set_=update_set
        )
        db.execute(stmt)
    else:
        existing = db.query(QualityAnalysis).filter(QualityAnalysis.requirement_id == requirement_id).first()
        if existing:
            for k, v in update_set.items():
                setattr(existing, k, v)
        else:
            db.add(QualityAnalysis(id=uuid.uuid4(), **values))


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
                agent_name="iris",
                task="quality_analysis",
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
        logger.error(f"Failed to record failure activity in primary session: {exc}", exc_info=True)
        # Attempt fallback using a completely separate SessionLocal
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
                        agent_name="iris",
                        task="quality_analysis",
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
            logger.error(f"Failed to record failure activity in fallback SessionLocal: {iso_exc}", exc_info=True)


def execute_iris_for_project(
    project_id: UUID,
    requirement_id: Optional[UUID],
    db: Session
) -> AgentResult:
    """
    Executes Iris (Requirement Quality Agent) for a project or specific requirement.

    Flow:
    1. Retrieve project and target requirement(s) from PostgreSQL.
    2. Record AgentActivity (status="started").
    3. For each requirement:
       - Run Iris hybrid analysis (spaCy NLP signals + Gemini reasoning).
       - Atomically upsert QualityAnalysis record in PostgreSQL.
       - Apply quality gate to update requirement status.
    4. Record AgentActivity (status="completed").
    5. Return standardized AgentResult.
    """
    start_time = time.time()
    start_dt = utc_now()
    activity_id = uuid.uuid4()

    # 1. Retrieve project
    project = db.query(Project).filter(Project.id == project_id).first()
    if not project:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Project with ID '{project_id}' not found."
        )

    # 2. Retrieve target requirements
    if requirement_id:
        req = (
            db.query(Requirement)
            .filter(Requirement.id == requirement_id, Requirement.project_id == project_id)
            .first()
        )
        if not req:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Requirement with ID '{requirement_id}' not found in project '{project_id}'."
            )
        target_requirements = [req]
    else:
        target_requirements = (
            db.query(Requirement)
            .filter(Requirement.project_id == project_id)
            .order_by(Requirement.created_at.asc())
            .all()
        )

    if not target_requirements:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Project '{project.name}' has no requirements to analyze. Run Ada first to generate requirements."
        )

    # 3. Record AgentActivity (status="started")
    input_data = {
        "project_name": project.name,
        "requirement_count": len(target_requirements),
        "requirement_id": str(requirement_id) if requirement_id else None
    }
    activity = AgentActivity(
        id=activity_id,
        project_id=project.id,
        agent_name="iris",
        task="quality_analysis",
        status="started",
        input_data=input_data,
        start_time=start_dt,
        source="real_llm"
    )
    db.add(activity)
    db.commit()

    iris_agent = agent_registry.get("iris")
    project_context = f"{project.name}: {project.description or ''}"
    analysis_results = []
    overall_scores = []
    last_model_used = iris_agent.client.model_name
    last_source_used = "real_llm"

    try:
        # 4. Perform quality analysis on each requirement
        for req in target_requirements:
            agent_res: AgentResult = iris_agent.run({
                "requirement_text": req.text,
                "requirement_type": req.type,
                "project_context": project_context
            })

            if not agent_res.success or not agent_res.output:
                req_id = req.id
                req_err = agent_res.error
                model_used = agent_res.model or last_model_used
                db.rollback()
                record_failed_activity(
                    project_id=project_id,
                    activity_id=activity_id,
                    error_message=f"Analysis failed on requirement '{req_id}': {req_err}",
                    start_time=start_time,
                    start_dt=start_dt,
                    input_data=input_data,
                    model=model_used,
                    db_session=db
                )
                return agent_res

            out = agent_res.output
            last_model_used = agent_res.model or last_model_used
            last_source_used = agent_res.source or last_source_used
            score = float(out["overall_score"])
            overall_scores.append(score)

            # Apply Quality Gate to update requirement status
            gate_status, is_approved = evaluate_quality_gate(score)
            req.status = gate_status

            # Atomically upsert QualityAnalysis record in PostgreSQL / SQLite
            upsert_quality_analysis(
                db=db,
                requirement_id=req.id,
                overall_score=out["overall_score"],
                completeness_score=out["completeness_score"],
                clarity_score=out["clarity_score"],
                ambiguity_score=out["ambiguity_score"],
                issues=out.get("issues", []),
                suggested_rewrite=out.get("suggested_rewrite"),
                analyzed_at=utc_now()
            )

            analysis_results.append({
                "requirement_id": str(req.id),
                "requirement_text": req.text,
                "status": req.status,
                "analysis": out
            })

        end_dt = utc_now()
        duration_ms = round((time.time() - start_time) * 1000, 2)
        avg_score = round(sum(overall_scores) / len(overall_scores), 2) if overall_scores else 0.0

        # 5. Finalize AgentActivity
        summary_output = {
            "analyzed_count": len(target_requirements),
            "average_quality_score": avg_score,
            "results": analysis_results
        }

        # Update activity in primary session
        current_activity = db.query(AgentActivity).filter(AgentActivity.id == activity_id).first()
        if current_activity:
            current_activity.status = "completed"
            current_activity.output_data = summary_output
            current_activity.end_time = end_dt
            current_activity.duration_ms = duration_ms
            current_activity.model = last_model_used
            current_activity.source = last_source_used
            current_activity.error = None
        else:
            current_activity = AgentActivity(
                id=activity_id,
                project_id=project_id,
                agent_name="iris",
                task="quality_analysis",
                status="completed",
                input_data=input_data,
                output_data=summary_output,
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
            agent="iris",
            source=last_source_used,
            model=last_model_used,
            output=summary_output,
            error=None,
            duration_ms=duration_ms
        )

    except Exception as exc:
        db.rollback()
        logger.error(f"Error during Iris execution for project {project_id}: {exc}", exc_info=True)
        record_failed_activity(
            project_id=project_id,
            activity_id=activity_id,
            error_message=f"Iris database persistence failed: {str(exc)}",
            start_time=start_time,
            start_dt=start_dt,
            input_data=input_data,
            model=last_model_used,
            db_session=db
        )
        duration_ms = round((time.time() - start_time) * 1000, 2)
        return AgentResult(
            success=False,
            agent="iris",
            source="real_llm",
            model=last_model_used,
            output=None,
            error=f"Iris execution failed: {str(exc)}",
            duration_ms=duration_ms
        )

