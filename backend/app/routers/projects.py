from typing import List
from uuid import UUID
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from sqlalchemy import func

from app.core.database import get_db
from app.models.project import Project
from app.models.requirement import Requirement
from app.models.architecture import Architecture
from app.models.database_schema import DatabaseSchema
from app.models.api_specification import ApiSpecification
from app.models.security_audit import SecurityAudit
from app.models.test_case import TestCase
from app.models.project_plan import ProjectPlan
from app.models.srs_document import SrsDocument
from app.models.agent_activity import AgentActivity
from app.schemas.project import ProjectCreate, ProjectUpdate, ProjectResponse
from app.schemas.blueprint import BlueprintResponse
from app.schemas.project_summary import (
    ProjectSummaryResponse,
    RequirementSummary,
    ArchitectureSummary,
    DatabaseSummary,
    ApiSummary,
    SecuritySummary,
    TestingSummary,
    PlanningSummary,
    SrsSummary,
    TraceabilitySummaryMetrics,
    AgentStatusSummary,
    RecentActivityItem,
)
from app.services.traceability_service import traceability_service


router = APIRouter(prefix="/api/projects", tags=["Projects"])


@router.post("", response_model=ProjectResponse, status_code=status.HTTP_201_CREATED)
def create_project(project_in: ProjectCreate, db: Session = Depends(get_db)):
    """
    Create a new project in the database.
    """
    db_project = Project(
        name=project_in.name,
        description=project_in.description,
        target_users=project_in.target_users,
        status=project_in.status or "draft"
    )
    db.add(db_project)
    db.commit()
    db.refresh(db_project)
    
    # Calculate requirement count (0 on creation)
    response_data = ProjectResponse.model_validate(db_project)
    response_data.requirement_count = 0
    return response_data


@router.get("", response_model=List[ProjectResponse])
def list_projects(
    skip: int = 0,
    limit: int = 100,
    db: Session = Depends(get_db)
):
    """
    Retrieve all projects with their requirement counts.
    """
    # Query projects along with requirement counts
    projects = (
        db.query(Project)
        .order_by(Project.created_at.desc())
        .offset(skip)
        .limit(limit)
        .all()
    )
    
    result = []
    for proj in projects:
        req_count = db.query(func.count(Requirement.id)).filter(Requirement.project_id == proj.id).scalar() or 0
        p_res = ProjectResponse.model_validate(proj)
        p_res.requirement_count = req_count
        result.append(p_res)
        
    return result


@router.get("/{id}", response_model=ProjectResponse)
def get_project(id: UUID, db: Session = Depends(get_db)):
    """
    Retrieve a specific project by UUID.
    """
    project = db.query(Project).filter(Project.id == id).first()
    if not project:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Project with ID '{id}' not found"
        )
    
    req_count = db.query(func.count(Requirement.id)).filter(Requirement.project_id == project.id).scalar() or 0
    response_data = ProjectResponse.model_validate(project)
    response_data.requirement_count = req_count
    return response_data


@router.patch("/{id}", response_model=ProjectResponse)
def update_project(id: UUID, project_update: ProjectUpdate, db: Session = Depends(get_db)):
    """
    Update a project by UUID (partial update).
    """
    project = db.query(Project).filter(Project.id == id).first()
    if not project:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Project with ID '{id}' not found"
        )

    update_data = project_update.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(project, field, value)

    db.commit()
    db.refresh(project)

    req_count = db.query(func.count(Requirement.id)).filter(Requirement.project_id == project.id).scalar() or 0
    response_data = ProjectResponse.model_validate(project)
    response_data.requirement_count = req_count
    return response_data


@router.delete("/{id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_project(id: UUID, db: Session = Depends(get_db)):
    """
    Delete a project and cascade delete all associated requirements and analyses.
    """
    project = db.query(Project).filter(Project.id == id).first()
    if not project:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Project with ID '{id}' not found"
        )

    db.delete(project)
    db.commit()
    return None


@router.get("/{id}/blueprint", response_model=BlueprintResponse)
def get_project_blueprint(id: UUID, db: Session = Depends(get_db)):
    """
    Retrieve or compute the canonical Domain Blueprint for a project.
    """
    project = db.query(Project).filter(Project.id == id).first()
    if not project:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Project with ID '{id}' not found"
        )

    statement = project.description or "General software application with standard requirements."
    from app.services.blueprint_service import blueprint_service
    return blueprint_service.generate_blueprint(
        problem_statement=statement,
        project_name=project.name,
        project_id=str(project.id)
    )


@router.post("/blueprint/generate", response_model=BlueprintResponse)
def generate_arbitrary_blueprint(payload: dict):
    """
    Generate a canonical Domain Blueprint for an arbitrary problem statement (without saving a project).
    """
    problem_statement = payload.get("problem_statement") or payload.get("description") or ""
    project_name = payload.get("project_name") or payload.get("name") or "Software Application"
    project_id = payload.get("project_id")

    from app.services.blueprint_service import blueprint_service
    return blueprint_service.generate_blueprint(
        problem_statement=problem_statement,
        project_name=project_name,
        project_id=project_id
    )


@router.get(
    "/{id}/summary",
    response_model=ProjectSummaryResponse,
    summary="Get full SDLC project summary"
)
def get_project_summary(id: UUID, db: Session = Depends(get_db)):
    """
    Authoritative, database-backed summary for the Unified SDLC Workspace.
    Aggregates artifact counts, agent statuses, traceability coverage, and recent activities.
    """
    project = db.query(Project).filter(Project.id == id).first()
    if not project:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Project with ID '{id}' not found"
        )

    # 1. Requirements Summary
    total_reqs = db.query(func.count(Requirement.id)).filter(Requirement.project_id == id).scalar() or 0
    func_reqs = db.query(func.count(Requirement.id)).filter(Requirement.project_id == id, Requirement.type == "functional").scalar() or 0
    nfunc_reqs = db.query(func.count(Requirement.id)).filter(Requirement.project_id == id, Requirement.type == "non_functional").scalar() or 0
    story_reqs = db.query(func.count(Requirement.id)).filter(Requirement.project_id == id, Requirement.type == "user_story").scalar() or 0
    req_summary = RequirementSummary(
        total=total_reqs,
        functional=func_reqs,
        non_functional=nfunc_reqs,
        user_stories=story_reqs,
        status="READY" if total_reqs > 0 else "NOT_STARTED"
    )

    # 2. Architecture Summary
    arch = db.query(Architecture).filter(Architecture.project_id == id).first()
    arch_components = len(arch.components) if arch and arch.components else 0
    arch_patterns = 1 if (arch and arch.architecture_pattern) else 0
    arch_summary = ArchitectureSummary(
        components=arch_components,
        patterns=arch_patterns,
        status="READY" if arch else "NOT_STARTED"
    )

    # 3. Database Summary
    dbs = db.query(DatabaseSchema).filter(DatabaseSchema.project_id == id).first()
    db_tables = len(dbs.tables) if dbs and dbs.tables else 0
    db_rels = len(dbs.relationships) if dbs and dbs.relationships else 0
    db_summary = DatabaseSummary(
        tables=db_tables,
        relationships=db_rels,
        status="READY" if dbs else "NOT_STARTED"
    )

    # 4. API Summary
    apis = db.query(ApiSpecification).filter(ApiSpecification.project_id == id).first()
    api_endpoints = len(apis.endpoints) if apis and apis.endpoints else 0
    api_summary = ApiSummary(
        endpoints=api_endpoints,
        status="READY" if apis else "NOT_STARTED"
    )

    # 5. Security Summary
    sec = db.query(SecurityAudit).filter(SecurityAudit.project_id == id).first()
    sec_threats = len(sec.threat_model) if sec and isinstance(sec.threat_model, list) else 0
    sec_controls = len(sec.recommendations) if sec and isinstance(sec.recommendations, list) else 0
    sec_score = float(sec.security_score) if sec and sec.security_score is not None else None
    sec_summary = SecuritySummary(
        threats=sec_threats,
        controls=sec_controls,
        security_score=sec_score,
        status="READY" if sec else "NOT_STARTED"
    )

    # 6. Testing Summary (Deterministic QA Engine)
    tc_count = db.query(func.count(TestCase.id)).filter(TestCase.project_id == id).scalar() or 0
    test_summary = TestingSummary(
        test_cases=tc_count,
        status="READY" if tc_count > 0 else "NOT_STARTED"
    )

    # 7. Planning Summary
    plan = db.query(ProjectPlan).filter(ProjectPlan.project_id == id).first()
    plan_sprints = len(plan.sprints) if plan and plan.sprints else 0
    plan_tasks = len(plan.work_breakdown_structure) if plan and plan.work_breakdown_structure else 0
    plan_summary = PlanningSummary(
        sprints=plan_sprints,
        tasks=plan_tasks,
        status="READY" if plan else "NOT_STARTED"
    )

    # 8. SRS Summary
    srs = db.query(SrsDocument).filter(SrsDocument.project_id == id).first()
    srs_sections = len(srs.sections) if srs and srs.sections else 0
    srs_version = srs.document_version if srs else None
    srs_summary = SrsSummary(
        sections=srs_sections,
        version=srs_version,
        status="READY" if srs else "NOT_STARTED"
    )

    # 9. Traceability Summary Metrics
    trace_data = traceability_service.get_traceability(db, id)
    trace_summary_obj = trace_data.get("summary", {})
    trace_metrics = TraceabilitySummaryMetrics(
        coverage=trace_summary_obj.get("requirement_traceability_coverage", 0.0),
        valid=trace_summary_obj.get("status_counts", {}).get("VALID", 0),
        warning=trace_summary_obj.get("status_counts", {}).get("WARNING", 0),
        error=trace_summary_obj.get("status_counts", {}).get("ERROR", 0),
        orphan=trace_summary_obj.get("orphan_requirements", 0),
        status="READY" if trace_data.get("links") else "NOT_STARTED"
    )

    # 10. Agent Statuses (All 8 AI Agents)
    agent_names = ["ada", "iris", "atlas", "nova", "flux", "sentinel", "orion", "scribe"]
    agent_status_dict = {}
    for aname in agent_names:
        latest_act = (
            db.query(AgentActivity)
            .filter(AgentActivity.project_id == id, AgentActivity.agent_name == aname)
            .order_by(AgentActivity.created_at.desc())
            .first()
        )
        if latest_act:
            agent_status_dict[aname] = latest_act.status.lower()
        else:
            if aname == "ada" and total_reqs > 0:
                agent_status_dict[aname] = "completed"
            elif aname == "atlas" and arch:
                agent_status_dict[aname] = "completed"
            elif aname == "nova" and dbs:
                agent_status_dict[aname] = "completed"
            elif aname == "flux" and apis:
                agent_status_dict[aname] = "completed"
            elif aname == "sentinel" and sec:
                agent_status_dict[aname] = "completed"
            elif aname == "orion" and plan:
                agent_status_dict[aname] = "completed"
            elif aname == "scribe" and srs:
                agent_status_dict[aname] = "completed"
            else:
                agent_status_dict[aname] = "not_started"

    agent_status_summary = AgentStatusSummary(**agent_status_dict)

    # 11. Workflow Completion Percentage (transparent: 9 artifact stages)
    stages_ready = sum([
        1 if req_summary.status == "READY" else 0,
        1 if (agent_status_dict.get("iris") == "completed" or (project.requirements and any(r.quality_analysis for r in project.requirements))) else 0,
        1 if arch_summary.status == "READY" else 0,
        1 if db_summary.status == "READY" else 0,
        1 if api_summary.status == "READY" else 0,
        1 if sec_summary.status == "READY" else 0,
        1 if test_summary.status == "READY" else 0,
        1 if plan_summary.status == "READY" else 0,
        1 if srs_summary.status == "READY" else 0
    ])
    workflow_completion = round((stages_ready / 9.0) * 100.0, 1)

    # 12. Recent Activities (from PostgreSQL agent_activities)
    recent_acts = (
        db.query(AgentActivity)
        .filter(AgentActivity.project_id == id)
        .order_by(AgentActivity.created_at.desc())
        .limit(10)
        .all()
    )
    recent_activity_items = [
        RecentActivityItem(
            id=str(act.id),
            agent_name=act.agent_name,
            task=act.task,
            status=act.status,
            duration_ms=float(act.duration_ms) if act.duration_ms is not None else None,
            created_at=act.created_at.isoformat()
        )
        for act in recent_acts
    ]

    # Domain resolution
    statement = project.description or "General software application with standard requirements."
    from app.services.blueprint_service import blueprint_service
    bp = blueprint_service.generate_blueprint(
        problem_statement=statement,
        project_name=project.name,
        project_id=str(project.id)
    )
    domain_name = bp.blueprint.domain if (bp and hasattr(bp, "blueprint") and bp.blueprint) else "Software Engineering"

    return ProjectSummaryResponse(
        project_id=project.id,
        project_name=project.name,
        description=project.description,
        domain=domain_name,
        status=project.status,
        workflow_completion=workflow_completion,
        requirements=req_summary,
        architecture=arch_summary,
        database=db_summary,
        api=api_summary,
        security=sec_summary,
        testing=test_summary,
        planning=plan_summary,
        srs=srs_summary,
        traceability=trace_metrics,
        agents=agent_status_summary,
        recent_activities=recent_activity_items,
        created_at=project.created_at,
        last_updated=project.updated_at
    )


