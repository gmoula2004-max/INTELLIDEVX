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
from app.models.srs_document import SrsDocument
from app.models.agent_activity import AgentActivity
from app.core.config import settings
from app.schemas.agent import AgentResult

logger = logging.getLogger(__name__)


def utc_now() -> datetime:
    return datetime.now(timezone.utc)


def upsert_srs_document(
    db: Session,
    project_id: UUID,
    output_data: Dict[str, Any]
) -> SrsDocument:
    """
    Atomically upsert SrsDocument record using ON CONFLICT DO UPDATE on project_id.
    Supports PostgreSQL (pg_insert) and SQLite (sqlite_insert) dialects.
    Falls back to safe query-then-update logic if another dialect is used.
    """
    bind = db.get_bind()
    dialect_name = bind.dialect.name if bind else ""
    now = utc_now()

    values = {
        "project_id": project_id,
        "document_title": str(output_data.get("document_title", "Software Requirements Specification")),
        "document_version": str(output_data.get("document_version", "1.0.0")),
        "document_status": str(output_data.get("document_status", "draft")),
        "executive_summary": output_data["executive_summary"],
        "sections": output_data.get("sections", []),
        "functional_requirements": output_data.get("functional_requirements", []),
        "non_functional_requirements": output_data.get("non_functional_requirements", []),
        "stakeholder_summary": output_data.get("stakeholder_summary", []),
        "architecture_summary": output_data.get("architecture_summary", {}),
        "database_summary": output_data.get("database_summary", {}),
        "api_summary": output_data.get("api_summary", {}),
        "security_summary": output_data.get("security_summary", {}),
        "project_plan_summary": output_data.get("project_plan_summary", {}),
        "requirement_traceability": output_data.get("requirement_traceability", []),
        "assumptions": output_data.get("assumptions", []),
        "glossary": output_data.get("glossary", []),
        "references": output_data.get("references", []),
        "document_markdown": output_data["document_markdown"],
        "updated_at": now
    }

    update_set = {
        "document_title": str(output_data.get("document_title", "Software Requirements Specification")),
        "document_version": str(output_data.get("document_version", "1.0.0")),
        "document_status": str(output_data.get("document_status", "draft")),
        "executive_summary": output_data["executive_summary"],
        "sections": output_data.get("sections", []),
        "functional_requirements": output_data.get("functional_requirements", []),
        "non_functional_requirements": output_data.get("non_functional_requirements", []),
        "stakeholder_summary": output_data.get("stakeholder_summary", []),
        "architecture_summary": output_data.get("architecture_summary", {}),
        "database_summary": output_data.get("database_summary", {}),
        "api_summary": output_data.get("api_summary", {}),
        "security_summary": output_data.get("security_summary", {}),
        "project_plan_summary": output_data.get("project_plan_summary", {}),
        "requirement_traceability": output_data.get("requirement_traceability", []),
        "assumptions": output_data.get("assumptions", []),
        "glossary": output_data.get("glossary", []),
        "references": output_data.get("references", []),
        "document_markdown": output_data["document_markdown"],
        "updated_at": now
    }

    if dialect_name == "postgresql":
        from sqlalchemy.dialects.postgresql import insert as pg_insert
        stmt = pg_insert(SrsDocument).values(id=uuid.uuid4(), created_at=now, **values)
        stmt = stmt.on_conflict_do_update(
            index_elements=["project_id"],
            set_=update_set
        )
        db.execute(stmt)
    elif dialect_name == "sqlite":
        from sqlalchemy.dialects.sqlite import insert as sqlite_insert
        stmt = sqlite_insert(SrsDocument).values(id=uuid.uuid4(), created_at=now, **values)
        stmt = stmt.on_conflict_do_update(
            index_elements=["project_id"],
            set_=update_set
        )
        db.execute(stmt)
    else:
        existing = db.query(SrsDocument).filter(SrsDocument.project_id == project_id).first()
        if existing:
            for k, v in update_set.items():
                setattr(existing, k, v)
        else:
            db.add(SrsDocument(id=uuid.uuid4(), created_at=now, **values))

    db.flush()
    doc = db.query(SrsDocument).filter(SrsDocument.project_id == project_id).first()
    return doc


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
                agent_name="scribe",
                task="srs_documentation",
                status="failed",
                input_data=input_data,
                start_time=start_dt,
                end_time=end_dt,
                duration_ms=duration_ms,
                model=model or "gemini-3.6-flash",
                source="real_llm",
                error=error_message
            )
            db_session.add(failed_act)
        db_session.commit()
    except Exception as act_err:
        logger.error(f"Failed to record failed AgentActivity for Scribe: {act_err}")
        db_session.rollback()


def execute_scribe_for_project(
    project_id: UUID,
    db: Session
) -> AgentResult:
    """
    Execute Scribe (Principal Documentation & SRS Engineer) for a target Project.
    Strict prerequisite validation:
      1. Project must exist in database -> 404 Not Found
      2. Ada Requirements must exist -> 400 Bad Request
      3. Iris Quality Analyses must exist -> 400 Bad Request
      4. Atlas Architecture must exist -> 400 Bad Request
      5. Nova Database Schema must exist -> 400 Bad Request
      6. Flux API Specification must exist -> 400 Bad Request
      7. Sentinel Security Audit must exist -> 400 Bad Request
      8. Orion Project Plan must exist -> 400 Bad Request
    """
    start_time = time.time()
    start_dt = utc_now()
    activity_id = uuid.uuid4()
    agent_name = "scribe"
    task_name = "srs_documentation"

    # 1. Project validation
    project = db.query(Project).filter(Project.id == project_id).first()
    if not project:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Project with id '{project_id}' not found."
        )

    # 2. Ada requirements validation
    requirements = db.query(Requirement).filter(Requirement.project_id == project_id).all()
    if not requirements:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot generate SRS: Ada requirements are missing. Run Ada first."
        )

    # 3. Iris quality analysis validation
    req_ids = [r.id for r in requirements]
    quality_analyses = db.query(QualityAnalysis).filter(QualityAnalysis.requirement_id.in_(req_ids)).all()
    if not quality_analyses:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot generate SRS: Iris quality analysis is missing. Run Iris first."
        )

    # 4. Atlas architecture validation
    architecture = db.query(Architecture).filter(Architecture.project_id == project_id).first()
    if not architecture:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot generate SRS: Atlas architecture is missing. Run Atlas first."
        )

    # 5. Nova database schema validation
    database_schema = db.query(DatabaseSchema).filter(DatabaseSchema.project_id == project_id).first()
    if not database_schema:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot generate SRS: Nova database schema is missing. Run Nova first."
        )

    # 6. Flux API specification validation
    api_specification = db.query(ApiSpecification).filter(ApiSpecification.project_id == project_id).first()
    if not api_specification:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot generate SRS: Flux API specification is missing. Run Flux first."
        )

    # 7. Sentinel security audit validation
    security_audit = db.query(SecurityAudit).filter(SecurityAudit.project_id == project_id).first()
    if not security_audit:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot generate SRS: Sentinel security audit is missing. Run Sentinel first."
        )

    # 8. Orion project plan validation
    project_plan = db.query(ProjectPlan).filter(ProjectPlan.project_id == project_id).first()
    if not project_plan:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot generate SRS: Orion project plan is missing. Run Orion first."
        )

    scribe_agent = agent_registry.get("scribe")
    model_name = getattr(scribe_agent.client, "model_name", settings.GEMINI_MODEL)
    if hasattr(model_name, "_mock_name"):
        model_name = settings.GEMINI_MODEL

    # Context assembly
    reqs_data = [
        {
            "id": str(r.id),
            "text": r.text,
            "type": r.type,
            "priority": r.priority,
            "status": r.status,
            "source": r.source
        }
        for r in requirements
    ]
    qa_data = [
        {
            "requirement_id": str(qa.requirement_id),
            "overall_score": qa.overall_score,
            "completeness_score": qa.completeness_score,
            "clarity_score": qa.clarity_score,
            "ambiguity_score": qa.ambiguity_score,
            "issues": qa.issues or [],
            "suggested_rewrite": qa.suggested_rewrite
        }
        for qa in quality_analyses
    ]
    arch_data = {
        "architectural_pattern": getattr(architecture, "architecture_pattern", None) or getattr(architecture, "architectural_pattern", "Modular Monolith"),
        "system_overview": getattr(architecture, "architecture_summary", None) or getattr(architecture, "system_overview", ""),
        "components": getattr(architecture, "components", []) or [],
        "tech_stack": getattr(architecture, "technology_recommendations", {}) or getattr(architecture, "tech_stack", {}),
        "adrs": getattr(architecture, "adrs", []) or [],
        "scalability_analysis": getattr(architecture, "scalability_considerations", []) or getattr(architecture, "scalability_analysis", []),
        "security_considerations": getattr(architecture, "security_considerations", []) or []
    }
    schema_data = {
        "database_engine": getattr(database_schema, "database_type", None) or getattr(database_schema, "database_engine", "PostgreSQL"),
        "schema_overview": getattr(database_schema, "schema_summary", None) or getattr(database_schema, "schema_overview", ""),
        "tables": getattr(database_schema, "tables", []) or [],
        "relationships": getattr(database_schema, "relationships", []) or [],
        "indexes": getattr(database_schema, "indexes", []) or [],
        "migration_strategy": getattr(database_schema, "migration_strategy", "Alembic")
    }
    api_data = {
        "openapi_version": getattr(api_specification, "version", "1.0.0"),
        "title": getattr(api_specification, "api_summary", "API"),
        "description": getattr(api_specification, "api_summary", ""),
        "base_url": getattr(api_specification, "base_path", "/api/v1"),
        "endpoints": getattr(api_specification, "endpoints", []) or [],
        "auth_strategies": getattr(api_specification, "authentication", {}) or [],
        "common_headers": getattr(api_specification, "common_headers", []) or [],
        "error_envelopes": getattr(api_specification, "error_responses", []) or []
    }
    sec_data = {
        "security_score": security_audit.security_score,
        "risk_level": security_audit.risk_level,
        "threat_model": security_audit.threat_model or [],
        "authentication_review": security_audit.authentication_review or {},
        "authorization_review": security_audit.authorization_review or {},
        "api_security_findings": security_audit.api_security_findings or [],
        "database_security_findings": security_audit.database_security_findings or [],
        "data_protection_findings": security_audit.data_protection_findings or [],
        "vulnerabilities": security_audit.vulnerabilities or [],
        "recommendations": security_audit.recommendations or [],
        "compliance_considerations": security_audit.compliance_considerations or [],
        "security_summary": security_audit.security_summary
    }
    plan_data = {
        "methodology": project_plan.methodology,
        "roadmap_summary": project_plan.roadmap_summary,
        "project_duration": project_plan.project_duration,
        "team_size": project_plan.team_size,
        "team_roles": project_plan.team_roles or [],
        "milestones": project_plan.milestones or [],
        "epics": project_plan.epics or [],
        "work_breakdown_structure": project_plan.work_breakdown_structure or [],
        "sprints": project_plan.sprints or [],
        "dependencies": project_plan.dependencies or [],
        "risks": project_plan.risks or [],
        "assumptions": project_plan.assumptions or [],
        "delivery_metrics": project_plan.delivery_metrics or {},
        "project_summary": project_plan.project_summary
    }

    input_payload = {
        "project_id": str(project_id),
        "project_name": project.name,
        "description": project.description,
        "target_users": project.target_users,
        "requirements_count": len(requirements),
        "quality_analyses_count": len(quality_analyses),
        "architecture_id": str(architecture.id),
        "database_schema_id": str(database_schema.id),
        "api_specification_id": str(api_specification.id),
        "security_audit_id": str(security_audit.id),
        "project_plan_id": str(project_plan.id)
    }

    # Record started activity
    activity = AgentActivity(
        id=activity_id,
        project_id=project_id,
        agent_name=agent_name,
        task=task_name,
        status="started",
        input_data=input_payload,
        start_time=start_dt,
        model=str(model_name),
        source="real_llm"
    )
    db.add(activity)
    try:
        db.commit()
    except Exception as e:
        logger.warning(f"Could not commit started activity: {e}")
        db.rollback()

    context = {
        "project_name": project.name,
        "description": project.description,
        "target_users": project.target_users,
        "requirements": reqs_data,
        "quality_analyses": qa_data,
        "architecture": arch_data,
        "database_schema": schema_data,
        "api_specification": api_data,
        "security_audit": sec_data,
        "project_plan": plan_data
    }

    try:
        agent_result = scribe_agent.run(context)
    except Exception as e:
        err_msg = f"Scribe execution error: {str(e)}"
        record_failed_activity(
            project_id=project_id,
            activity_id=activity_id,
            error_message=err_msg,
            start_time=start_time,
            start_dt=start_dt,
            input_data=input_payload,
            model=str(model_name),
            db_session=db
        )
        return AgentResult(
            success=False,
            agent=agent_name,
            source="real_llm",
            model=str(model_name),
            error=err_msg,
            duration_ms=round((time.time() - start_time) * 1000, 2)
        )

    if not agent_result.success or not agent_result.output:
        err_msg = agent_result.error or "Scribe failed to generate structured SRS."
        record_failed_activity(
            project_id=project_id,
            activity_id=activity_id,
            error_message=err_msg,
            start_time=start_time,
            start_dt=start_dt,
            input_data=input_payload,
            model=str(model_name),
            db_session=db
        )
        return agent_result

    # Persist via atomic upsert
    try:
        upsert_srs_document(db=db, project_id=project_id, output_data=agent_result.output)

        end_dt = utc_now()
        duration_ms = round((time.time() - start_time) * 1000, 2)

        # Update activity to completed
        resolved_model = str(agent_result.model or model_name)
        resolved_source = agent_result.source or "real_llm"
        existing_act = db.query(AgentActivity).filter(AgentActivity.id == activity_id).first()
        if existing_act:
            existing_act.status = "completed"
            existing_act.end_time = end_dt
            existing_act.duration_ms = duration_ms
            existing_act.model = resolved_model
            existing_act.source = resolved_source
            existing_act.output_data = {
                "document_title": agent_result.output.get("document_title"),
                "document_version": agent_result.output.get("document_version"),
                "document_status": agent_result.output.get("document_status"),
                "sections_count": len(agent_result.output.get("sections", [])),
                "traceability_count": len(agent_result.output.get("requirement_traceability", [])),
                "glossary_count": len(agent_result.output.get("glossary", [])),
                "markdown_length": len(agent_result.output.get("document_markdown", ""))
            }
        else:
            completed_act = AgentActivity(
                id=activity_id,
                project_id=project_id,
                agent_name=agent_name,
                task=task_name,
                status="completed",
                input_data=input_payload,
                output_data={
                    "document_title": agent_result.output.get("document_title"),
                    "document_version": agent_result.output.get("document_version"),
                    "document_status": agent_result.output.get("document_status"),
                    "sections_count": len(agent_result.output.get("sections", [])),
                    "traceability_count": len(agent_result.output.get("requirement_traceability", [])),
                    "glossary_count": len(agent_result.output.get("glossary", [])),
                    "markdown_length": len(agent_result.output.get("document_markdown", ""))
                },
                start_time=start_dt,
                end_time=end_dt,
                duration_ms=duration_ms,
                model=resolved_model,
                source=resolved_source
            )
            db.add(completed_act)

        db.commit()
        return agent_result

    except Exception as db_err:
        db.rollback()
        err_msg = f"Database persistence failed during Scribe upsert: {str(db_err)}"
        logger.error(err_msg)
        record_failed_activity(
            project_id=project_id,
            activity_id=activity_id,
            error_message=err_msg,
            start_time=start_time,
            start_dt=start_dt,
            input_data=input_payload,
            model=str(model_name),
            db_session=db
        )
        return AgentResult(
            success=False,
            agent=agent_name,
            source="real_llm",
            model=str(model_name),
            error=err_msg,
            duration_ms=round((time.time() - start_time) * 1000, 2)
        )


def get_srs_document_for_project(
    project_id: UUID,
    db: Session
) -> SrsDocument:
    """
    Retrieve persisted SrsDocument record for a project.
    Raises HTTP 404 if no SRS document exists.
    Never calls Gemini or regenerates.
    """
    doc = db.query(SrsDocument).filter(SrsDocument.project_id == project_id).first()
    if not doc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"SRS document not found for project '{project_id}'."
        )
    return doc
