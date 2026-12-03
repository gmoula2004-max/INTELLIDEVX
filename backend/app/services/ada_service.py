import time
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional
from uuid import UUID
from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.agents.registry import agent_registry
from app.models.project import Project
from app.models.requirement import Requirement
from app.models.agent_activity import AgentActivity
from app.schemas.agent import AgentResult


def utc_now():
    return datetime.now(timezone.utc)


def execute_ada_for_project(
    project_id: UUID,
    db: Session,
    revision_feedback: Optional[Dict[str, Any]] = None,
) -> AgentResult:
    """
    Executes Ada (Business Analyst Agent) for a specific project.
    
    Flow:
    1. Fetch project and problem statement from PostgreSQL.
    2. Record AgentActivity (status="started").
    3. Invoke AdaAgent with real LLM reasoning.
    4. On success:
       - Persist generated requirements into the PostgreSQL `requirements` table (source="ada_real").
       - Update project status.
       - Record AgentActivity (status="completed").
    5. On failure:
       - Record AgentActivity (status="failed").
    6. Return standardized AgentResult.
    """
    start_time = time.time()
    start_dt = utc_now()

    # 1. Retrieve project from PostgreSQL
    project = db.query(Project).filter(Project.id == project_id).first()
    if not project:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Project with ID '{project_id}' not found."
        )

    if not project.description or not project.description.strip():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Project '{project.name}' has no problem statement/description. Please provide a description first."
        )

    # 2. Record initial AgentActivity
    activity = AgentActivity(
        project_id=project.id,
        agent_name="ada",
        task="requirements_generation",
        status="started",
        input_data={
            "project_name": project.name,
            "description": project.description,
            "target_users": project.target_users
        },
        start_time=start_dt,
        source="real_llm"
    )
    db.add(activity)
    db.commit()
    db.refresh(activity)

    # 3. Retrieve Ada from registry and run
    ada_agent = agent_registry.get("ada")
    result: AgentResult = ada_agent.run({
        "project_name": project.name,
        "description": project.description,
        "target_users": project.target_users,
        "revision_feedback": revision_feedback,
    })

    end_dt = utc_now()
    duration_ms = round((time.time() - start_time) * 1000, 2)

    # 4. Handle results and database persistence
    if result.success and result.output:
        output_payload = result.output

        # Replace previous Ada-generated requirements so re-runs and Iris revision loops are idempotent
        # while preserving any manually authored requirements.
        db.query(Requirement).filter(
            Requirement.project_id == project.id,
            Requirement.source == "ada_real"
        ).delete(synchronize_session=False)
        db.flush()

        # Persist requirements in database
        saved_requirements: List[Requirement] = []

        # Functional requirements
        for req_data in output_payload.get("functional_requirements", []):
            db_req = Requirement(
                project_id=project.id,
                text=req_data["text"],
                type="functional",
                priority=req_data.get("priority", "high"),
                status="draft",
                source="ada_real"
            )
            db.add(db_req)
            saved_requirements.append(db_req)

        # Non-functional requirements
        for req_data in output_payload.get("non_functional_requirements", []):
            db_req = Requirement(
                project_id=project.id,
                text=req_data["text"],
                type="non_functional",
                priority=req_data.get("priority", "medium"),
                status="draft",
                source="ada_real"
            )
            db.add(db_req)
            saved_requirements.append(db_req)

        # User stories
        for req_data in output_payload.get("user_stories", []):
            db_req = Requirement(
                project_id=project.id,
                text=req_data["text"],
                type="user_story",
                priority=req_data.get("priority", "medium"),
                status="draft",
                source="ada_real"
            )
            db.add(db_req)
            saved_requirements.append(db_req)

        # Update project status
        project.status = "requirements_generated"

        # Update AgentActivity
        activity.status = "completed"
        activity.output_data = output_payload
        activity.end_time = end_dt
        activity.duration_ms = duration_ms
        activity.model = result.model
        activity.source = result.source

        db.commit()
        db.refresh(activity)

        # Enrich result with saved counts and IDs
        result.output["persisted_requirement_count"] = len(saved_requirements)
        result.output["activity_id"] = str(activity.id)

    else:
        # Mark activity as failed
        activity.status = "failed"
        activity.error = result.error
        activity.end_time = end_dt
        activity.duration_ms = duration_ms
        activity.model = result.model
        db.commit()

    return result
