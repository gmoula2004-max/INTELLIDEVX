import uuid
from datetime import datetime, timezone
import pytest
from pydantic import ValidationError
from unittest.mock import MagicMock
from fastapi import HTTPException

from app.models.project import Project
from app.models.requirement import Requirement
from app.models.quality_analysis import QualityAnalysis
from app.models.architecture import Architecture
from app.models.database_schema import DatabaseSchema
from app.models.api_specification import ApiSpecification
from app.models.security_audit import SecurityAudit
from app.models.project_plan import ProjectPlan
from app.models.agent_activity import AgentActivity
from app.schemas.agent import (
    OrionOutputSchema,
    TeamRoleItem,
    MilestoneItem,
    TaskItem,
    EpicItem,
    SprintItem,
    RiskItem,
    DependencyItem,
    DeliveryMetrics,
    AgentResult
)
from app.agents.orion import OrionAgent
from app.services.orion_service import (
    execute_orion_for_project,
    get_project_plan_for_project
)


VALID_ORION_OUTPUT = {
    "methodology": "Agile Scrum",
    "roadmap_summary": "Comprehensive 4-sprint Agile delivery plan transitioning foundational models to production-ready releases.",
    "project_duration": "8 weeks (4 two-week sprints)",
    "team_size": 5,
    "team_roles": [
        {
            "role": "Lead Architect / Backend Engineer",
            "responsibilities": ["System design", "FastAPI backend services", "Database migrations"],
            "estimated_allocation": "100%"
        },
        {
            "role": "Frontend Engineer",
            "responsibilities": ["React UI implementation", "State management", "API integration"],
            "estimated_allocation": "100%"
        }
    ],
    "milestones": [
        {
            "milestone_id": "MLS-001",
            "name": "Foundation & Core Data Layer Operational",
            "description": "PostgreSQL relational schemas deployed and authentication gateway operational.",
            "target_sprint": "Sprint 1",
            "dependencies": [],
            "acceptance_criteria": ["Alembic migrations pass cleanly", "JWT login functional"]
        },
        {
            "milestone_id": "MLS-002",
            "name": "Core Business APIs Complete",
            "description": "Primary domain business workflows and CRUD APIs implemented.",
            "target_sprint": "Sprint 2",
            "dependencies": ["MLS-001"],
            "acceptance_criteria": ["All REST endpoints return expected status codes"]
        }
    ],
    "epics": [
        {
            "epic_id": "EPC-001",
            "name": "Core Platform & Authentication",
            "objective": "Establish secure data foundation, authentication, and user access control.",
            "requirements_covered": ["REQ-001", "REQ-002"],
            "tasks": ["TSK-001", "TSK-002"],
            "total_story_points": 13
        },
        {
            "epic_id": "EPC-002",
            "name": "Domain Workflows & REST APIs",
            "objective": "Implement primary resource management services and client endpoints.",
            "requirements_covered": ["REQ-003"],
            "tasks": ["TSK-003"],
            "total_story_points": 8
        }
    ],
    "work_breakdown_structure": [
        {
            "task_id": "TSK-001",
            "title": "PostgreSQL Schema Migrations",
            "description": "Implement DDL migrations and verify relational integrity.",
            "epic": "EPC-001",
            "sprint": "Sprint 1",
            "priority": "high",
            "story_points": 5,
            "estimated_hours": 16.0,
            "dependencies": [],
            "assigned_role": "Backend Engineer",
            "acceptance_criteria": ["Alembic migration passes"],
            "status": "todo"
        },
        {
            "task_id": "TSK-002",
            "title": "JWT Authentication Middleware",
            "description": "Implement token validation, refresh mechanism, and RBAC.",
            "epic": "EPC-001",
            "sprint": "Sprint 1",
            "priority": "critical",
            "story_points": 8,
            "estimated_hours": 24.0,
            "dependencies": ["TSK-001"],
            "assigned_role": "Backend Engineer",
            "acceptance_criteria": ["Bearer token verified on protected endpoints"],
            "status": "todo"
        }
    ],
    "tasks": [
        {
            "task_id": "TSK-001",
            "title": "PostgreSQL Schema Migrations",
            "description": "Implement DDL migrations and verify relational integrity.",
            "epic": "EPC-001",
            "sprint": "Sprint 1",
            "priority": "high",
            "story_points": 5,
            "estimated_hours": 16.0,
            "dependencies": [],
            "assigned_role": "Backend Engineer",
            "acceptance_criteria": ["Alembic migration passes"],
            "status": "todo"
        },
        {
            "task_id": "TSK-002",
            "title": "JWT Authentication Middleware",
            "description": "Implement token validation, refresh mechanism, and RBAC.",
            "epic": "EPC-001",
            "sprint": "Sprint 1",
            "priority": "critical",
            "story_points": 8,
            "estimated_hours": 24.0,
            "dependencies": ["TSK-001"],
            "assigned_role": "Backend Engineer",
            "acceptance_criteria": ["Bearer token verified on protected endpoints"],
            "status": "todo"
        }
    ],
    "sprints": [
        {
            "sprint_id": "SPRINT-1",
            "name": "Sprint 1: Architecture & Foundation",
            "goal": "Deploy persistent data store, authentication service, and baseline API routes.",
            "duration": "2 weeks",
            "tasks": ["TSK-001", "TSK-002"],
            "total_story_points": 13,
            "dependencies": [],
            "deliverables": ["Running database", "Auth API"],
            "risks": ["Database migration delay"]
        },
        {
            "sprint_id": "SPRINT-2",
            "name": "Sprint 2: Core Domain APIs",
            "goal": "Implement core business logic and API endpoints.",
            "duration": "2 weeks",
            "tasks": ["TSK-003"],
            "total_story_points": 8,
            "dependencies": ["SPRINT-1"],
            "deliverables": ["Working CRUD APIs"],
            "risks": ["Integration complexity"]
        }
    ],
    "dependencies": [
        {
            "dependency_id": "DEP-001",
            "source": "API Implementation",
            "target": "Database Migration",
            "description": "REST endpoints require underlying PostgreSQL tables to exist.",
            "dependency_type": "technical",
            "blocking": True
        }
    ],
    "risks": [
        {
            "risk_id": "RSK-001",
            "title": "Integration Latency Risk",
            "description": "External API latency might exceed expected performance thresholds.",
            "category": "Technical",
            "probability": "medium",
            "impact": "high",
            "severity": "high",
            "mitigation": "Introduce asynchronous background workers and redis caching.",
            "contingency": "Graceful degradation mode with circuit breakers.",
            "owner": "Lead Architect"
        }
    ],
    "assumptions": [
        "Development environment has access to PostgreSQL 16.",
        "Engineering team possesses expertise in Python FastAPI and React."
    ],
    "delivery_metrics": {
        "total_story_points": 21,
        "total_tasks": 2,
        "total_epics": 2,
        "total_sprints": 2,
        "estimated_hours": 40.0,
        "critical_dependencies": 1,
        "high_risk_count": 1
    },
    "project_summary": "Comprehensive executive summary of the agile delivery plan and delivery governance."
}


# ---------------------------------------------------------------------------
# 1-6: Schema Validation Tests
# ---------------------------------------------------------------------------

def test_orion_schema_validation():
    """1. Test that valid Orion output parses cleanly under strict Pydantic validation."""
    schema = OrionOutputSchema.model_validate(VALID_ORION_OUTPUT)
    assert schema.methodology == "Agile Scrum"
    assert schema.team_size == 5
    assert len(schema.team_roles) == 2
    assert len(schema.milestones) == 2
    assert len(schema.epics) == 2
    assert len(schema.sprints) == 2
    assert len(schema.dependencies) == 1
    assert len(schema.risks) == 1
    assert schema.delivery_metrics.total_story_points == 21


def test_orion_invalid_story_points():
    """2. Test that negative story_points raises a ValidationError."""
    invalid_task = {
        **VALID_ORION_OUTPUT,
        "work_breakdown_structure": [
            {
                "task_id": "TSK-001",
                "title": "Invalid Task",
                "description": "Negative story points",
                "epic": "EPC-001",
                "sprint": "Sprint 1",
                "priority": "high",
                "story_points": -3,
                "estimated_hours": 10.0,
                "dependencies": [],
                "assigned_role": "Developer",
                "acceptance_criteria": [],
                "status": "todo"
            }
        ]
    }
    # Test TaskItem validation directly
    with pytest.raises(ValidationError):
        TaskItem(
            task_id="TSK-001",
            title="Task",
            description="Desc",
            epic="EPC-001",
            sprint="Sprint 1",
            priority="high",
            story_points=-5,
            estimated_hours=10.0,
            assigned_role="Dev"
        )


def test_orion_invalid_risk_scales():
    """3. Test that invalid probability, impact, or severity raises a ValidationError."""
    with pytest.raises(ValidationError):
        RiskItem(
            risk_id="RSK-001",
            title="Risk",
            description="Desc",
            category="Technical",
            probability="impossible",  # Invalid
            impact="high",
            severity="high",
            mitigation="Mitigation",
            contingency="Contingency",
            owner="Owner"
        )

    with pytest.raises(ValidationError):
        RiskItem(
            risk_id="RSK-001",
            title="Risk",
            description="Desc",
            category="Technical",
            probability="high",
            impact="catastrophic",  # Invalid
            severity="high",
            mitigation="Mitigation",
            contingency="Contingency",
            owner="Owner"
        )


def test_orion_missing_required_fields():
    """4. Test that omitting required fields raises a ValidationError."""
    missing_summary = {k: v for k, v in VALID_ORION_OUTPUT.items() if k != "roadmap_summary"}
    with pytest.raises(ValidationError):
        OrionOutputSchema.model_validate(missing_summary)

    missing_project_summary = {k: v for k, v in VALID_ORION_OUTPUT.items() if k != "project_summary"}
    with pytest.raises(ValidationError):
        OrionOutputSchema.model_validate(missing_project_summary)


def test_orion_duplicate_task_id_validation():
    """5. Test that duplicate task_id in work_breakdown_structure raises a ValidationError."""
    duplicate_wbs = {
        **VALID_ORION_OUTPUT,
        "work_breakdown_structure": [
            {
                "task_id": "TSK-001",
                "title": "Task 1",
                "description": "Desc 1",
                "epic": "EPC-001",
                "sprint": "Sprint 1",
                "priority": "high",
                "story_points": 3,
                "estimated_hours": 8.0,
                "dependencies": [],
                "assigned_role": "Developer",
                "acceptance_criteria": [],
                "status": "todo"
            },
            {
                "task_id": "TSK-001",  # Duplicate ID
                "title": "Task 1 Duplicate",
                "description": "Desc 2",
                "epic": "EPC-001",
                "sprint": "Sprint 1",
                "priority": "medium",
                "story_points": 2,
                "estimated_hours": 4.0,
                "dependencies": [],
                "assigned_role": "Developer",
                "acceptance_criteria": [],
                "status": "todo"
            }
        ]
    }
    with pytest.raises(ValidationError) as exc_info:
        OrionOutputSchema.model_validate(duplicate_wbs)
    assert "Duplicate task_id" in str(exc_info.value)


def test_orion_duplicate_sprint_id_validation():
    """6. Test that duplicate sprint_id in sprints raises a ValidationError."""
    duplicate_sprints = {
        **VALID_ORION_OUTPUT,
        "sprints": [
            {
                "sprint_id": "SPRINT-1",
                "name": "Sprint 1",
                "goal": "Goal 1",
                "duration": "2 weeks",
                "tasks": [],
                "total_story_points": 10,
                "dependencies": [],
                "deliverables": [],
                "risks": []
            },
            {
                "sprint_id": "SPRINT-1",  # Duplicate ID
                "name": "Sprint 1 Duplicate",
                "goal": "Goal 2",
                "duration": "2 weeks",
                "tasks": [],
                "total_story_points": 10,
                "dependencies": [],
                "deliverables": [],
                "risks": []
            }
        ]
    }
    with pytest.raises(ValidationError) as exc_info:
        OrionOutputSchema.model_validate(duplicate_sprints)
    assert "Duplicate sprint_id" in str(exc_info.value)


# ---------------------------------------------------------------------------
# 7-9: Orion Agent Tests
# ---------------------------------------------------------------------------

def test_orion_agent_success():
    """7. Test OrionAgent successfully executes with mocked Gemini response."""
    mock_client = MagicMock()
    mock_client.model_name = "gemini-3.6-flash"
    mock_client.generate_structured_json.return_value = VALID_ORION_OUTPUT

    agent = OrionAgent(client=mock_client)
    context = {
        "project_name": "Agile Delivery Project",
        "description": "Comprehensive enterprise agile delivery plan.",
        "requirements": [{"type": "functional", "priority": "high", "text": "Requirement 1"}],
        "quality_analyses": [{"overall_score": 88.0}],
        "architecture": {"architecture_style": "Modular Monolith"},
        "database_schema": {"tables": []},
        "api_specification": {"endpoints": []},
        "security_audit": {"security_score": 85.0}
    }

    result = agent.run(context)
    assert result.success is True
    assert result.agent == "orion"
    assert result.source == "real_llm"
    assert result.model == "gemini-3.6-flash"
    assert result.output["methodology"] == "Agile Scrum"
    assert result.output["team_size"] == 5
    assert result.error is None


def test_orion_agent_missing_context():
    """8. Test OrionAgent returns failure when project name or description is missing."""
    mock_client = MagicMock()
    mock_client.model_name = "gemini-3.6-flash"
    agent = OrionAgent(client=mock_client)

    res1 = agent.run({"project_name": ""})
    assert res1.success is False
    assert "Project name is required" in res1.error

    res2 = agent.run({"project_name": "Test", "description": "  "})
    assert res2.success is False
    assert "Problem statement / description is required" in res2.error


def test_orion_agent_gemini_failure():
    """9. Test OrionAgent gracefully handles LLM generation failure."""
    mock_client = MagicMock()
    mock_client.model_name = "gemini-3.6-flash"
    mock_client.generate_structured_json.side_effect = Exception("Service unavailable")

    agent = OrionAgent(client=mock_client)
    context = {
        "project_name": "Agile Delivery Project",
        "description": "Comprehensive enterprise agile delivery plan."
    }

    result = agent.run(context)
    assert result.success is False
    assert result.output is None
    assert "Orion execution failed" in result.error
    assert "Service unavailable" in result.error


# ---------------------------------------------------------------------------
# 10-16: Dependency Validation Tests
# ---------------------------------------------------------------------------

def test_execute_orion_project_not_found(db_session):
    """10. Test execute_orion_for_project raises 404 when project does not exist."""
    random_id = uuid.uuid4()
    with pytest.raises(HTTPException) as exc_info:
        execute_orion_for_project(random_id, db_session)
    assert exc_info.value.status_code == 404


def test_execute_orion_missing_ada(db_session):
    """11. Test execute_orion_for_project raises 400 when Ada requirements are missing."""
    project = Project(
        id=uuid.uuid4(),
        name="Empty Project",
        description="No requirements created yet.",
        created_at=datetime.now(timezone.utc)
    )
    db_session.add(project)
    db_session.commit()

    with pytest.raises(HTTPException) as exc_info:
        execute_orion_for_project(project.id, db_session)
    assert exc_info.value.status_code == 400
    assert "Ada requirements are missing" in exc_info.value.detail


def test_execute_orion_missing_iris(db_session):
    """12. Test execute_orion_for_project raises 400 when Iris quality analyses are missing."""
    project = Project(
        id=uuid.uuid4(),
        name="Project without Iris",
        description="Requirements exist but Iris quality analysis has not run.",
        created_at=datetime.now(timezone.utc)
    )
    db_session.add(project)
    db_session.flush()

    req = Requirement(
        id=uuid.uuid4(),
        project_id=project.id,
        text="The system shall process orders.",
        type="functional",
        priority="high",
        created_at=datetime.now(timezone.utc)
    )
    db_session.add(req)
    db_session.commit()

    with pytest.raises(HTTPException) as exc_info:
        execute_orion_for_project(project.id, db_session)
    assert exc_info.value.status_code == 400
    assert "Iris quality analysis is missing" in exc_info.value.detail


def test_execute_orion_missing_atlas(db_session):
    """13. Test execute_orion_for_project raises 400 when Atlas architecture is missing."""
    project = Project(
        id=uuid.uuid4(),
        name="Project without Atlas",
        description="Requirements and Iris exist, but Atlas has not run.",
        created_at=datetime.now(timezone.utc)
    )
    db_session.add(project)
    db_session.flush()

    req = Requirement(
        id=uuid.uuid4(),
        project_id=project.id,
        text="The system shall process orders.",
        type="functional",
        priority="high",
        created_at=datetime.now(timezone.utc)
    )
    db_session.add(req)
    db_session.flush()

    qa = QualityAnalysis(
        id=uuid.uuid4(),
        requirement_id=req.id,
        overall_score=85.0,
        completeness_score=85.0,
        clarity_score=85.0,
        ambiguity_score=15.0,
        issues=[],
        analyzed_at=datetime.now(timezone.utc)
    )
    db_session.add(qa)
    db_session.commit()

    with pytest.raises(HTTPException) as exc_info:
        execute_orion_for_project(project.id, db_session)
    assert exc_info.value.status_code == 400
    assert "Atlas architecture is missing" in exc_info.value.detail


def test_execute_orion_missing_nova(db_session):
    """14. Test execute_orion_for_project raises 400 when Nova database schema is missing."""
    project = Project(
        id=uuid.uuid4(),
        name="Project without Nova",
        description="Architecture exists but Nova has not run.",
        created_at=datetime.now(timezone.utc)
    )
    db_session.add(project)
    db_session.flush()

    req = Requirement(
        id=uuid.uuid4(),
        project_id=project.id,
        text="The system shall process orders.",
        type="functional",
        priority="high",
        created_at=datetime.now(timezone.utc)
    )
    db_session.add(req)
    db_session.flush()

    qa = QualityAnalysis(
        id=uuid.uuid4(),
        requirement_id=req.id,
        overall_score=85.0,
        completeness_score=85.0,
        clarity_score=85.0,
        ambiguity_score=15.0,
        issues=[],
        analyzed_at=datetime.now(timezone.utc)
    )
    db_session.add(qa)
    db_session.flush()

    arch = Architecture(
        id=uuid.uuid4(),
        project_id=project.id,
        architecture_style="Modular Monolith",
        architecture_pattern="Clean Architecture",
        components=[],
        services=[],
        frontend={},
        backend={},
        database={},
        external_integrations=[],
        technology_recommendations={},
        security_considerations=[],
        scalability_considerations=[],
        data_flow=[],
        architecture_summary="Summary",
        created_at=datetime.now(timezone.utc),
        updated_at=datetime.now(timezone.utc)
    )
    db_session.add(arch)
    db_session.commit()

    with pytest.raises(HTTPException) as exc_info:
        execute_orion_for_project(project.id, db_session)
    assert exc_info.value.status_code == 400
    assert "Nova database schema is missing" in exc_info.value.detail


def test_execute_orion_missing_flux(db_session):
    """15. Test execute_orion_for_project raises 400 when Flux API specification is missing."""
    project = Project(
        id=uuid.uuid4(),
        name="Project without Flux",
        description="Nova exists but Flux has not run.",
        created_at=datetime.now(timezone.utc)
    )
    db_session.add(project)
    db_session.flush()

    req = Requirement(
        id=uuid.uuid4(),
        project_id=project.id,
        text="The system shall process orders.",
        type="functional",
        priority="high",
        created_at=datetime.now(timezone.utc)
    )
    db_session.add(req)
    db_session.flush()

    qa = QualityAnalysis(
        id=uuid.uuid4(),
        requirement_id=req.id,
        overall_score=85.0,
        completeness_score=85.0,
        clarity_score=85.0,
        ambiguity_score=15.0,
        issues=[],
        analyzed_at=datetime.now(timezone.utc)
    )
    db_session.add(qa)
    db_session.flush()

    arch = Architecture(
        id=uuid.uuid4(),
        project_id=project.id,
        architecture_style="Modular Monolith",
        architecture_pattern="Clean Architecture",
        components=[],
        services=[],
        frontend={},
        backend={},
        database={},
        external_integrations=[],
        technology_recommendations={},
        security_considerations=[],
        scalability_considerations=[],
        data_flow=[],
        architecture_summary="Summary",
        created_at=datetime.now(timezone.utc),
        updated_at=datetime.now(timezone.utc)
    )
    db_session.add(arch)
    db_session.flush()

    schema = DatabaseSchema(
        id=uuid.uuid4(),
        project_id=project.id,
        database_type="PostgreSQL",
        tables=[],
        relationships=[],
        indexes=[],
        constraints=[],
        normalization_notes=[],
        schema_summary="Summary",
        created_at=datetime.now(timezone.utc),
        updated_at=datetime.now(timezone.utc)
    )
    db_session.add(schema)
    db_session.commit()

    with pytest.raises(HTTPException) as exc_info:
        execute_orion_for_project(project.id, db_session)
    assert exc_info.value.status_code == 400
    assert "Flux API specification is missing" in exc_info.value.detail


def test_execute_orion_missing_sentinel(db_session):
    """16. Test execute_orion_for_project raises 400 when Sentinel security audit is missing."""
    project = Project(
        id=uuid.uuid4(),
        name="Project without Sentinel",
        description="Flux exists but Sentinel has not run.",
        created_at=datetime.now(timezone.utc)
    )
    db_session.add(project)
    db_session.flush()

    req = Requirement(
        id=uuid.uuid4(),
        project_id=project.id,
        text="The system shall process orders.",
        type="functional",
        priority="high",
        created_at=datetime.now(timezone.utc)
    )
    db_session.add(req)
    db_session.flush()

    qa = QualityAnalysis(
        id=uuid.uuid4(),
        requirement_id=req.id,
        overall_score=85.0,
        completeness_score=85.0,
        clarity_score=85.0,
        ambiguity_score=15.0,
        issues=[],
        analyzed_at=datetime.now(timezone.utc)
    )
    db_session.add(qa)
    db_session.flush()

    arch = Architecture(
        id=uuid.uuid4(),
        project_id=project.id,
        architecture_style="Modular Monolith",
        architecture_pattern="Clean Architecture",
        components=[],
        services=[],
        frontend={},
        backend={},
        database={},
        external_integrations=[],
        technology_recommendations={},
        security_considerations=[],
        scalability_considerations=[],
        data_flow=[],
        architecture_summary="Summary",
        created_at=datetime.now(timezone.utc),
        updated_at=datetime.now(timezone.utc)
    )
    db_session.add(arch)
    db_session.flush()

    schema = DatabaseSchema(
        id=uuid.uuid4(),
        project_id=project.id,
        database_type="PostgreSQL",
        tables=[],
        relationships=[],
        indexes=[],
        constraints=[],
        normalization_notes=[],
        schema_summary="Summary",
        created_at=datetime.now(timezone.utc),
        updated_at=datetime.now(timezone.utc)
    )
    db_session.add(schema)
    db_session.flush()

    api_spec = ApiSpecification(
        id=uuid.uuid4(),
        project_id=project.id,
        api_style="REST",
        base_path="/api",
        version="v1",
        authentication={},
        authorization={},
        endpoints=[],
        request_schemas=[],
        response_schemas=[],
        error_responses=[],
        security_considerations=[],
        api_summary="Summary",
        created_at=datetime.now(timezone.utc),
        updated_at=datetime.now(timezone.utc)
    )
    db_session.add(api_spec)
    db_session.commit()

    with pytest.raises(HTTPException) as exc_info:
        execute_orion_for_project(project.id, db_session)
    assert exc_info.value.status_code == 400
    assert "Sentinel security audit is missing" in exc_info.value.detail


# ---------------------------------------------------------------------------
# Helper fixture for complete upstream project
# ---------------------------------------------------------------------------

@pytest.fixture
def fully_populated_project(db_session):
    """Creates a project with all 6 preceding artifacts (Ada, Iris, Atlas, Nova, Flux, Sentinel)."""
    project = Project(
        id=uuid.uuid4(),
        name="Enterprise Order Management",
        description="Scalable distributed order management system.",
        target_users="Customers, Fulfillment Staff, Admins",
        created_at=datetime.now(timezone.utc)
    )
    db_session.add(project)
    db_session.flush()

    req = Requirement(
        id=uuid.uuid4(),
        project_id=project.id,
        text="The system shall allow users to place and track orders.",
        type="functional",
        priority="high",
        created_at=datetime.now(timezone.utc)
    )
    db_session.add(req)
    db_session.flush()

    qa = QualityAnalysis(
        id=uuid.uuid4(),
        requirement_id=req.id,
        overall_score=90.0,
        completeness_score=90.0,
        clarity_score=90.0,
        ambiguity_score=10.0,
        issues=[],
        analyzed_at=datetime.now(timezone.utc)
    )
    db_session.add(qa)
    db_session.flush()

    arch = Architecture(
        id=uuid.uuid4(),
        project_id=project.id,
        architecture_style="Modular Monolith",
        architecture_pattern="Clean Architecture",
        components=[{"name": "OrderService"}],
        services=[{"name": "CoreAPI"}],
        frontend={"framework": "React"},
        backend={"language": "Python", "framework": "FastAPI"},
        database={"dialect": "PostgreSQL"},
        external_integrations=[],
        technology_recommendations={},
        security_considerations=["JWT Auth"],
        scalability_considerations=[],
        data_flow=[],
        architecture_summary="Summary",
        created_at=datetime.now(timezone.utc),
        updated_at=datetime.now(timezone.utc)
    )
    db_session.add(arch)
    db_session.flush()

    schema = DatabaseSchema(
        id=uuid.uuid4(),
        project_id=project.id,
        database_type="PostgreSQL",
        tables=[{"name": "orders"}],
        relationships=[],
        indexes=[],
        constraints=[],
        normalization_notes=["3NF"],
        schema_summary="Summary",
        created_at=datetime.now(timezone.utc),
        updated_at=datetime.now(timezone.utc)
    )
    db_session.add(schema)
    db_session.flush()

    api_spec = ApiSpecification(
        id=uuid.uuid4(),
        project_id=project.id,
        api_style="REST",
        base_path="/api",
        version="v1",
        authentication={"type": "Bearer"},
        authorization={"model": "RBAC"},
        endpoints=[{"method": "GET", "path": "/api/v1/orders", "summary": "Get orders"}],
        request_schemas=[],
        response_schemas=[],
        error_responses=[],
        security_considerations=[],
        api_summary="Summary",
        created_at=datetime.now(timezone.utc),
        updated_at=datetime.now(timezone.utc)
    )
    db_session.add(api_spec)
    db_session.flush()

    audit = SecurityAudit(
        id=uuid.uuid4(),
        project_id=project.id,
        security_score=85.0,
        risk_level="low",
        threat_model=[],
        authentication_review={"mechanism": "JWT"},
        authorization_review={"model": "RBAC"},
        api_security_findings=[],
        database_security_findings=[],
        data_protection_findings=[],
        vulnerabilities=[],
        recommendations=["Use HTTPS"],
        compliance_considerations=["OWASP"],
        security_summary="Summary",
        created_at=datetime.now(timezone.utc),
        updated_at=datetime.now(timezone.utc)
    )
    db_session.add(audit)
    db_session.commit()

    return project


# ---------------------------------------------------------------------------
# 17-22: Service, Persistence, Upsert & Activity Tests
# ---------------------------------------------------------------------------

def test_execute_orion_service_success(db_session, fully_populated_project, monkeypatch):
    """17. Test execute_orion_for_project executes OrionAgent and returns success."""
    mock_agent = MagicMock()
    mock_agent.name = "orion"
    mock_agent.client.model_name = "gemini-3.6-flash"
    mock_agent.run.return_value = AgentResult(
        success=True,
        agent="orion",
        source="real_llm",
        model="gemini-3.6-flash",
        output=VALID_ORION_OUTPUT,
        error=None,
        duration_ms=500.0
    )

    from app.agents.registry import agent_registry
    monkeypatch.setattr(agent_registry, "get", lambda name: mock_agent)

    result = execute_orion_for_project(fully_populated_project.id, db_session)
    assert result.success is True
    assert result.agent == "orion"
    assert result.source == "real_llm"
    assert result.model == "gemini-3.6-flash"
    assert result.output["methodology"] == "Agile Scrum"


def test_execute_orion_persistence(db_session, fully_populated_project, monkeypatch):
    """18. Test that execute_orion_for_project persists ProjectPlan in database."""
    mock_agent = MagicMock()
    mock_agent.name = "orion"
    mock_agent.client.model_name = "gemini-3.6-flash"
    mock_agent.run.return_value = AgentResult(
        success=True,
        agent="orion",
        source="real_llm",
        model="gemini-3.6-flash",
        output=VALID_ORION_OUTPUT,
        error=None,
        duration_ms=450.0
    )

    from app.agents.registry import agent_registry
    monkeypatch.setattr(agent_registry, "get", lambda name: mock_agent)

    execute_orion_for_project(fully_populated_project.id, db_session)

    plan = db_session.query(ProjectPlan).filter(ProjectPlan.project_id == fully_populated_project.id).first()
    assert plan is not None
    assert plan.methodology == "Agile Scrum"
    assert plan.team_size == 5
    assert len(plan.milestones) == 2
    assert len(plan.epics) == 2
    assert len(plan.sprints) == 2
    assert len(plan.risks) == 1
    # Check relationship
    assert plan.project.id == fully_populated_project.id
    assert fully_populated_project.project_plan.id == plan.id


def test_execute_orion_atomic_upsert(db_session, fully_populated_project, monkeypatch):
    """19. Test that repeated Orion execution updates existing ProjectPlan row in place."""
    mock_agent = MagicMock()
    mock_agent.name = "orion"
    mock_agent.client.model_name = "gemini-3.6-flash"
    mock_agent.run.return_value = AgentResult(
        success=True,
        agent="orion",
        source="real_llm",
        model="gemini-3.6-flash",
        output=VALID_ORION_OUTPUT,
        error=None,
        duration_ms=400.0
    )

    from app.agents.registry import agent_registry
    monkeypatch.setattr(agent_registry, "get", lambda name: mock_agent)

    # First run
    execute_orion_for_project(fully_populated_project.id, db_session)
    plan_1 = db_session.query(ProjectPlan).filter(ProjectPlan.project_id == fully_populated_project.id).first()
    first_id = plan_1.id
    assert plan_1.team_size == 5

    # Second run with modified fields
    updated_output = {
        **VALID_ORION_OUTPUT,
        "team_size": 7,
        "roadmap_summary": "Updated roadmap for 7 engineers."
    }
    mock_agent.run.return_value = AgentResult(
        success=True,
        agent="orion",
        source="real_llm",
        model="gemini-3.6-flash",
        output=updated_output,
        error=None,
        duration_ms=350.0
    )

    execute_orion_for_project(fully_populated_project.id, db_session)
    plan_2 = db_session.query(ProjectPlan).filter(ProjectPlan.project_id == fully_populated_project.id).first()

    assert plan_2.id == first_id
    assert plan_2.team_size == 7
    assert plan_2.roadmap_summary == "Updated roadmap for 7 engineers."


def test_execute_orion_repeated_execution_remains_one_row(db_session, fully_populated_project, monkeypatch):
    """20. Test that executing Orion multiple times maintains exactly one ProjectPlan row per project."""
    mock_agent = MagicMock()
    mock_agent.name = "orion"
    mock_agent.client.model_name = "gemini-3.6-flash"
    mock_agent.run.return_value = AgentResult(
        success=True,
        agent="orion",
        source="real_llm",
        model="gemini-3.6-flash",
        output=VALID_ORION_OUTPUT,
        error=None,
        duration_ms=400.0
    )

    from app.agents.registry import agent_registry
    monkeypatch.setattr(agent_registry, "get", lambda name: mock_agent)

    execute_orion_for_project(fully_populated_project.id, db_session)
    execute_orion_for_project(fully_populated_project.id, db_session)
    execute_orion_for_project(fully_populated_project.id, db_session)

    count = db_session.query(ProjectPlan).filter(ProjectPlan.project_id == fully_populated_project.id).count()
    assert count == 1


def test_execute_orion_agent_activity_completed(db_session, fully_populated_project, monkeypatch):
    """21. Test that successful Orion execution creates and completes an AgentActivity log."""
    mock_agent = MagicMock()
    mock_agent.name = "orion"
    mock_agent.client.model_name = "gemini-3.6-flash"
    mock_agent.run.return_value = AgentResult(
        success=True,
        agent="orion",
        source="real_llm",
        model="gemini-3.6-flash",
        output=VALID_ORION_OUTPUT,
        error=None,
        duration_ms=420.0
    )

    from app.agents.registry import agent_registry
    monkeypatch.setattr(agent_registry, "get", lambda name: mock_agent)

    execute_orion_for_project(fully_populated_project.id, db_session)

    activity = (
        db_session.query(AgentActivity)
        .filter(AgentActivity.project_id == fully_populated_project.id, AgentActivity.agent_name == "orion")
        .first()
    )
    assert activity is not None
    assert activity.status == "completed"
    assert activity.task == "project_planning"
    assert activity.source == "real_llm"
    assert activity.duration_ms is not None
    assert activity.output_data is not None


def test_execute_orion_agent_activity_failed(db_session, fully_populated_project, monkeypatch):
    """22. Test that failed Orion execution records status='failed' and rolls back cleanly."""
    mock_agent = MagicMock()
    mock_agent.name = "orion"
    mock_agent.client.model_name = "gemini-3.6-flash"
    mock_agent.run.return_value = AgentResult(
        success=False,
        agent="orion",
        source="real_llm",
        model="gemini-3.6-flash",
        output=None,
        error="Orion planning timeout",
        duration_ms=250.0
    )

    from app.agents.registry import agent_registry
    monkeypatch.setattr(agent_registry, "get", lambda name: mock_agent)

    proj_id = fully_populated_project.id
    result = execute_orion_for_project(proj_id, db_session)
    assert result.success is False

    activity = (
        db_session.query(AgentActivity)
        .filter(AgentActivity.project_id == proj_id, AgentActivity.agent_name == "orion")
        .first()
    )
    assert activity is not None
    assert activity.status == "failed"
    assert "Orion planning timeout" in activity.error

    # Ensure no ProjectPlan row was committed
    plan = db_session.query(ProjectPlan).filter(ProjectPlan.project_id == proj_id).first()
    assert plan is None


# ---------------------------------------------------------------------------
# 23-24: API Endpoint Integration Tests
# ---------------------------------------------------------------------------

def test_run_orion_post_endpoint(client, monkeypatch):
    """23. Test POST /api/agents/run with agent='orion' executes and returns AgentResult."""
    p_res = client.post(
        "/api/projects",
        json={"name": "Orion API Test", "description": "Testing Orion execution endpoint."}
    )
    project_id = p_res.json()["id"]

    mock_result = AgentResult(
        success=True,
        agent="orion",
        source="real_llm",
        model="gemini-3.6-flash",
        output=VALID_ORION_OUTPUT,
        error=None,
        duration_ms=380.0
    )

    import app.routers.agents as agents_router_module
    monkeypatch.setattr(
        agents_router_module,
        "execute_orion_for_project",
        lambda project_id, db: mock_result
    )

    response = client.post(
        "/api/agents/run",
        json={"project_id": project_id, "agent": "orion"}
    )
    assert response.status_code == 200
    data = response.json()
    assert data["success"] is True
    assert data["agent"] == "orion"
    assert data["output"]["methodology"] == "Agile Scrum"


def test_get_project_plan_endpoint(client, monkeypatch, db_session):
    """24. Test GET /api/projects/{project_id}/project-plan returns 200 with persisted plan or 404."""
    # 1. Project without plan returns 404
    p_res = client.post(
        "/api/projects",
        json={"name": "Plan GET Project", "description": "Testing GET project-plan endpoint."}
    )
    project_id = p_res.json()["id"]

    response = client.get(f"/api/projects/{project_id}/project-plan")
    assert response.status_code == 404
    assert "No project plan found" in response.json()["detail"]

    # 2. Add ProjectPlan record directly
    plan = ProjectPlan(
        id=uuid.uuid4(),
        project_id=uuid.UUID(project_id),
        methodology="Agile Scrum",
        roadmap_summary="Direct plan summary.",
        project_duration="6 weeks",
        team_size=4,
        team_roles=VALID_ORION_OUTPUT["team_roles"],
        milestones=VALID_ORION_OUTPUT["milestones"],
        epics=VALID_ORION_OUTPUT["epics"],
        work_breakdown_structure=VALID_ORION_OUTPUT["work_breakdown_structure"],
        sprints=VALID_ORION_OUTPUT["sprints"],
        dependencies=VALID_ORION_OUTPUT["dependencies"],
        risks=VALID_ORION_OUTPUT["risks"],
        assumptions=VALID_ORION_OUTPUT["assumptions"],
        delivery_metrics=VALID_ORION_OUTPUT["delivery_metrics"],
        project_summary="Direct executive summary.",
        created_at=datetime.now(timezone.utc),
        updated_at=datetime.now(timezone.utc)
    )
    db_session.add(plan)
    db_session.commit()

    get_res = client.get(f"/api/projects/{project_id}/project-plan")
    assert get_res.status_code == 200
    data = get_res.json()
    assert data["methodology"] == "Agile Scrum"
    assert data["team_size"] == 4
    assert data["roadmap_summary"] == "Direct plan summary."
