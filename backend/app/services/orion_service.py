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
from app.models.database_schema import DatabaseSchema
from app.models.api_specification import ApiSpecification
from app.models.security_audit import SecurityAudit
from app.models.project_plan import ProjectPlan
from app.models.agent_activity import AgentActivity
from app.core.config import settings
from app.schemas.agent import AgentResult

logger = logging.getLogger(__name__)


def utc_now() -> datetime:
    return datetime.now(timezone.utc)


def upsert_project_plan(
    db: Session,
    project_id: UUID,
    output_data: Dict[str, Any]
) -> ProjectPlan:
    """
    Atomically upsert ProjectPlan record using ON CONFLICT DO UPDATE on project_id.
    Supports PostgreSQL (pg_insert) and SQLite (sqlite_insert) dialects.
    Falls back to safe query-then-update logic if another dialect is used.
    """
    bind = db.get_bind()
    dialect_name = bind.dialect.name if bind else ""
    now = utc_now()

    values = {
        "project_id": project_id,
        "methodology": str(output_data.get("methodology", "Agile Scrum")),
        "roadmap_summary": output_data["roadmap_summary"],
        "project_duration": str(output_data.get("project_duration", "8 weeks")),
        "team_size": int(output_data.get("team_size", 5)),
        "team_roles": output_data.get("team_roles", []),
        "milestones": output_data.get("milestones", []),
        "epics": output_data.get("epics", []),
        "work_breakdown_structure": output_data.get("work_breakdown_structure", []),
        "sprints": output_data.get("sprints", []),
        "dependencies": output_data.get("dependencies", []),
        "risks": output_data.get("risks", []),
        "assumptions": output_data.get("assumptions", []),
        "delivery_metrics": output_data.get("delivery_metrics", {}),
        "project_summary": output_data["project_summary"],
        "updated_at": now
    }

    update_set = {
        "methodology": str(output_data.get("methodology", "Agile Scrum")),
        "roadmap_summary": output_data["roadmap_summary"],
        "project_duration": str(output_data.get("project_duration", "8 weeks")),
        "team_size": int(output_data.get("team_size", 5)),
        "team_roles": output_data.get("team_roles", []),
        "milestones": output_data.get("milestones", []),
        "epics": output_data.get("epics", []),
        "work_breakdown_structure": output_data.get("work_breakdown_structure", []),
        "sprints": output_data.get("sprints", []),
        "dependencies": output_data.get("dependencies", []),
        "risks": output_data.get("risks", []),
        "assumptions": output_data.get("assumptions", []),
        "delivery_metrics": output_data.get("delivery_metrics", {}),
        "project_summary": output_data["project_summary"],
        "updated_at": now
    }

    if dialect_name == "postgresql":
        from sqlalchemy.dialects.postgresql import insert as pg_insert
        stmt = pg_insert(ProjectPlan).values(id=uuid.uuid4(), created_at=now, **values)
        stmt = stmt.on_conflict_do_update(
            index_elements=["project_id"],
            set_=update_set
        )
        db.execute(stmt)
    elif dialect_name == "sqlite":
        from sqlalchemy.dialects.sqlite import insert as sqlite_insert
        stmt = sqlite_insert(ProjectPlan).values(id=uuid.uuid4(), created_at=now, **values)
        stmt = stmt.on_conflict_do_update(
            index_elements=["project_id"],
            set_=update_set
        )
        db.execute(stmt)
    else:
        existing = db.query(ProjectPlan).filter(ProjectPlan.project_id == project_id).first()
        if existing:
            for k, v in update_set.items():
                setattr(existing, k, v)
        else:
            db.add(ProjectPlan(id=uuid.uuid4(), created_at=now, **values))

    db.flush()
    plan = db.query(ProjectPlan).filter(ProjectPlan.project_id == project_id).first()
    return plan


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
                agent_name="orion",
                task="project_planning",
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
        logger.error(f"Failed to record Orion failure activity in primary session: {exc}", exc_info=True)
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
                        agent_name="orion",
                        task="project_planning",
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
            logger.error(f"Failed to record Orion failure activity in fallback SessionLocal: {iso_exc}", exc_info=True)


def execute_orion_for_project(
    project_id: UUID,
    db: Session
) -> AgentResult:
    """
    Executes Orion (Principal Project Manager & Agile Delivery Planner Agent) for a project.

    Pipeline: Ada -> Iris -> Atlas -> Nova -> Flux -> Sentinel -> Orion.

    Strict Validations:
    1. Project exists (404).
    2. Ada requirements exist (400).
    3. Iris quality analyses exist (400).
    4. Atlas architecture exists (400).
    5. Nova database schema exists (400).
    6. Flux API specification exists (400).
    7. Sentinel security audit exists (400).

    Persistence:
    - Atomically upsert ProjectPlan linked to project_id.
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
            detail="Cannot create project plan: Ada requirements are missing. Run Ada first."
        )

    # 3. Validate Iris quality analyses
    req_ids = [r.id for r in requirements]
    quality_analyses = (
        db.query(QualityAnalysis)
        .filter(QualityAnalysis.requirement_id.in_(req_ids))
        .all()
    )
    if not quality_analyses:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot create project plan: Iris quality analysis is missing. Run Iris first."
        )

    # 4. Validate Atlas architecture
    architecture = db.query(Architecture).filter(Architecture.project_id == project_id).first()
    if not architecture:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot create project plan: Atlas architecture is missing. Run Atlas first."
        )

    # 5. Validate Nova database schema
    database_schema = db.query(DatabaseSchema).filter(DatabaseSchema.project_id == project_id).first()
    if not database_schema:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot create project plan: Nova database schema is missing. Run Nova first."
        )

    # 6. Validate Flux API specification
    api_specification = db.query(ApiSpecification).filter(ApiSpecification.project_id == project_id).first()
    if not api_specification:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot create project plan: Flux API specification is missing. Run Flux first."
        )

    # 7. Validate Sentinel security audit
    security_audit = db.query(SecurityAudit).filter(SecurityAudit.project_id == project_id).first()
    if not security_audit:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot create project plan: Sentinel security audit is missing. Run Sentinel first."
        )

    # 8. Record AgentActivity (status="started")
    input_data = {
        "project_name": project.name,
        "requirement_count": len(requirements),
        "quality_analysis_count": len(quality_analyses),
        "architecture_style": architecture.architecture_style,
        "table_count": len(database_schema.tables) if database_schema.tables else 0,
        "endpoint_count": len(api_specification.endpoints) if api_specification.endpoints else 0,
        "security_score": security_audit.security_score
    }
    activity = AgentActivity(
        id=activity_id,
        project_id=project.id,
        agent_name="orion",
        task="project_planning",
        status="started",
        input_data=input_data,
        start_time=start_dt,
        model=settings.GEMINI_MODEL,
        source="real_llm"
    )
    db.add(activity)
    db.commit()

    orion_agent = agent_registry.get("orion")
    model_name = getattr(orion_agent.client, "model_name", settings.GEMINI_MODEL) if hasattr(orion_agent, "client") and orion_agent.client else settings.GEMINI_MODEL
    if hasattr(model_name, "_mock_name"):
        model_name = settings.GEMINI_MODEL

    # Prepare input context for Orion
    reqs_payload = [
        {"type": r.type, "priority": r.priority, "text": r.text}
        for r in requirements
    ]
    qa_payload = [
        {
            "overall_score": q.overall_score,
            "completeness_score": q.completeness_score,
            "clarity_score": q.clarity_score,
            "ambiguity_score": q.ambiguity_score,
            "issues": q.issues,
            "suggested_rewrite": q.suggested_rewrite
        }
        for q in quality_analyses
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
        "scalability_considerations": architecture.scalability_considerations,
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
    sec_payload = {
        "security_score": security_audit.security_score,
        "risk_level": security_audit.risk_level,
        "threat_model": security_audit.threat_model,
        "authentication_review": security_audit.authentication_review,
        "authorization_review": security_audit.authorization_review,
        "api_security_findings": security_audit.api_security_findings,
        "database_security_findings": security_audit.database_security_findings,
        "data_protection_findings": security_audit.data_protection_findings,
        "vulnerabilities": security_audit.vulnerabilities,
        "recommendations": security_audit.recommendations,
        "compliance_considerations": security_audit.compliance_considerations,
        "security_summary": security_audit.security_summary
    }

    context = {
        "project_name": project.name,
        "description": project.description or "",
        "target_users": project.target_users,
        "requirements": reqs_payload,
        "quality_analyses": qa_payload,
        "architecture": arch_payload,
        "database_schema": db_payload,
        "api_specification": api_payload,
        "security_audit": sec_payload
    }

    try:
        agent_res: AgentResult = orion_agent.run(context)
        last_model_used_name = str(agent_res.model or model_name)
        last_source_used = agent_res.source or "real_llm"

        if not agent_res.success or not agent_res.output:
            record_failed_activity(
                project_id=project_id,
                activity_id=activity_id,
                error_message=agent_res.error or "Orion returned unsuccessful result.",
                start_time=start_time,
                start_dt=start_dt,
                input_data=input_data,
                model=last_model_used_name,
                db_session=db
            )
            return agent_res

        out = agent_res.output

        # Atomically upsert ProjectPlan row
        upsert_project_plan(db=db, project_id=project_id, output_data=out)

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
                agent_name="orion",
                task="project_planning",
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
            agent="orion",
            source=last_source_used,
            model=last_model_used_name,
            output=out,
            error=None,
            duration_ms=duration_ms
        )

    except Exception as exc:
        db.rollback()
        logger.error(f"Error during Orion execution for project {project_id}: {exc}", exc_info=True)
        record_failed_activity(
            project_id=project_id,
            activity_id=activity_id,
            error_message=f"Orion database persistence failed: {str(exc)}",
            start_time=start_time,
            start_dt=start_dt,
            input_data=input_data,
            model=str(model_name),
            db_session=db
        )
        duration_ms = round((time.time() - start_time) * 1000, 2)
        return AgentResult(
            success=False,
            agent="orion",
            source="real_llm",
            model=str(model_name),
            output=None,
            error=f"Orion execution failed: {str(exc)}",
            duration_ms=duration_ms
        )


def get_project_plan_for_project(project_id: UUID, db: Session) -> ProjectPlan:
    """
    Retrieve the Project Plan specification for a project.
    Raises 404 if project or Project Plan does not exist.
    """
    project = db.query(Project).filter(Project.id == project_id).first()
    if not project:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Project with ID '{project_id}' not found."
        )

    plan = db.query(ProjectPlan).filter(ProjectPlan.project_id == project_id).first()
    if not plan:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"No project plan found for project '{project.name}'. Run Orion first."
        )

    return plan
