import uuid
from datetime import datetime, timezone
import pytest
from pydantic import ValidationError
from unittest.mock import MagicMock

from app.models.project import Project
from app.models.requirement import Requirement
from app.models.quality_analysis import QualityAnalysis
from app.models.architecture import Architecture
from app.models.agent_activity import AgentActivity
from app.schemas.agent import AtlasOutputSchema, AgentResult
from app.agents.atlas import AtlasAgent
from app.services.atlas_service import execute_atlas_for_project, get_architecture_for_project
from fastapi import HTTPException


VALID_ATLAS_OUTPUT = {
    "architecture_style": "Modular Monolith",
    "architecture_pattern": "Clean Architecture",
    "components": [
        {
            "name": "Order Management",
            "description": "Handles lifecycle of customer orders",
            "responsibilities": ["Validate orders", "Process payments"],
            "dependencies": ["Inventory Service"]
        }
    ],
    "services": [
        {
            "name": "API Gateway",
            "type": "Reverse Proxy / Gateway",
            "description": "Routes incoming traffic and enforces rate limits",
            "protocol": "HTTPS"
        }
    ],
    "frontend": {
        "framework": "React 19 + TypeScript",
        "state_management": "Zustand",
        "styling": "Vanilla CSS modules",
        "architecture": "Single Page Application (SPA)"
    },
    "backend": {
        "framework": "FastAPI",
        "runtime": "Python 3.12",
        "api_type": "RESTful JSON APIs",
        "architecture": "Layered domain-driven design"
    },
    "database": {
        "primary": "PostgreSQL 18",
        "caching": "Redis",
        "strategy": "Relational schema with JSONB metadata",
        "notes": "Connection pooling via SQLAlchemy"
    },
    "external_integrations": [
        {
            "service": "Stripe",
            "purpose": "Payment processing",
            "protocol": "REST API + Webhooks"
        }
    ],
    "technology_recommendations": {
        "language": "Python, TypeScript",
        "libraries": ["FastAPI", "SQLAlchemy", "Pydantic", "React"],
        "devops": ["Docker", "GitHub Actions"]
    },
    "security_considerations": [
        "JWT-based authentication with role-based access control",
        "AES-256 encryption at rest and TLS 1.3 in transit"
    ],
    "scalability_considerations": [
        "Stateless API design allowing horizontal pod autoscaling",
        "Redis caching for frequently accessed read endpoints"
    ],
    "data_flow": [
        {
            "step": 1,
            "flow": "Client -> API Gateway -> Auth Middleware -> Order Controller -> Postgres"
        }
    ],
    "architecture_summary": "A high-performance, modular monolith designed for scalable order processing."
}


def test_atlas_output_schema_valid():
    """Test AtlasOutputSchema accepts full valid dictionary."""
    schema = AtlasOutputSchema.model_validate(VALID_ATLAS_OUTPUT)
    assert schema.architecture_style == "Modular Monolith"
    assert len(schema.components) == 1
    assert schema.backend["framework"] == "FastAPI"


def test_atlas_output_schema_missing_fields():
    """Test AtlasOutputSchema raises ValidationError when required fields are missing."""
    invalid_data = {
        "architecture_style": "Microservices"
        # missing architecture_pattern, architecture_summary, etc.
    }
    with pytest.raises(ValidationError):
        AtlasOutputSchema.model_validate(invalid_data)


def test_atlas_agent_run_success():
    """Test AtlasAgent.run with mocked Gemini client."""
    mock_client = MagicMock()
    mock_client.model_name = "gemini-3.6-flash"
    mock_client.generate_structured_json.return_value = VALID_ATLAS_OUTPUT

    agent = AtlasAgent(client=mock_client)
    res = agent.run({
        "project_name": "Autonomous Delivery Fleet",
        "description": "Fleet dispatch and path planning for autonomous drones.",
        "target_users": "Operators and Fleet Managers",
        "requirements": [{"type": "functional", "priority": "high", "text": "System shall dispatch drones."}],
        "quality_analyses": [{"overall_score": 92.0, "issues": []}]
    })

    assert res.success is True
    assert res.agent == "atlas"
    assert res.model == "gemini-3.6-flash"
    assert res.output["architecture_style"] == "Modular Monolith"


def test_atlas_agent_run_missing_context():
    """Test AtlasAgent returns failure if project_name or description is missing."""
    mock_client = MagicMock()
    mock_client.model_name = "gemini-3.6-flash"
    agent = AtlasAgent(client=mock_client)

    res1 = agent.run({"project_name": ""})
    assert res1.success is False
    assert "Project name is required" in res1.error

    res2 = agent.run({"project_name": "Test", "description": "  "})
    assert res2.success is False
    assert "Problem statement / description is required" in res2.error



def test_execute_atlas_project_not_found(db_session):
    """Test execute_atlas_for_project raises 404 when project does not exist."""
    random_id = uuid.uuid4()
    with pytest.raises(HTTPException) as exc_info:
        execute_atlas_for_project(random_id, db_session)
    assert exc_info.value.status_code == 404


def test_execute_atlas_missing_requirements(db_session):
    """Test execute_atlas_for_project raises 400 when project has no requirements."""
    project = Project(
        id=uuid.uuid4(),
        name="Empty Project",
        description="No requirements created yet.",
        created_at=datetime.now(timezone.utc)
    )
    db_session.add(project)
    db_session.commit()

    with pytest.raises(HTTPException) as exc_info:
        execute_atlas_for_project(project.id, db_session)
    assert exc_info.value.status_code == 400
    assert "has no requirements" in exc_info.value.detail


def test_execute_atlas_missing_quality_analysis(db_session):
    """Test execute_atlas_for_project raises 400 when requirements are unanalyzed by Iris."""
    project = Project(
        id=uuid.uuid4(),
        name="Unanalyzed Project",
        description="Requirements exist but Iris has not run.",
        created_at=datetime.now(timezone.utc)
    )
    db_session.add(project)
    db_session.flush()

    req = Requirement(
        id=uuid.uuid4(),
        project_id=project.id,
        text="The system shall process batch telemetry.",
        type="functional",
        priority="high",
        created_at=datetime.now(timezone.utc)
    )
    db_session.add(req)
    db_session.commit()

    with pytest.raises(HTTPException) as exc_info:
        execute_atlas_for_project(project.id, db_session)
    assert exc_info.value.status_code == 400
    assert "unanalyzed requirements" in exc_info.value.detail


def test_execute_atlas_success_and_idempotency(db_session, monkeypatch):
    """
    Test execute_atlas_for_project:
    1. Runs successfully and creates Architecture row.
    2. Logs AgentActivity completed.
    3. Second run updates the existing Architecture row (no duplicates).
    """
    project = Project(
        id=uuid.uuid4(),
        name="Smart Hospital EHR",
        description="Clinical workflow and electronic health records system.",
        created_at=datetime.now(timezone.utc)
    )
    db_session.add(project)
    db_session.flush()

    req = Requirement(
        id=uuid.uuid4(),
        project_id=project.id,
        text="The system shall encrypt patient records at rest using AES-256.",
        type="non_functional",
        priority="high",
        created_at=datetime.now(timezone.utc)
    )
    db_session.add(req)
    db_session.flush()

    qa = QualityAnalysis(
        id=uuid.uuid4(),
        requirement_id=req.id,
        overall_score=95.0,
        completeness_score=95.0,
        clarity_score=95.0,
        ambiguity_score=95.0,
        issues=[],
        analyzed_at=datetime.now(timezone.utc)
    )
    db_session.add(qa)
    db_session.commit()

    # Mock AtlasAgent in registry
    from app.agents.registry import agent_registry
    mock_agent = MagicMock()
    mock_agent.client.model_name = "gemini-3.6-flash"
    mock_agent.run.return_value = AgentResult(
        success=True,
        agent="atlas",
        source="real_llm",
        model="gemini-3.6-flash",
        output=VALID_ATLAS_OUTPUT,
        error=None,
        duration_ms=450.0
    )
    monkeypatch.setattr(agent_registry, "get", lambda name: mock_agent if name == "atlas" else agent_registry._agents[name])

    # First run
    result1 = execute_atlas_for_project(project.id, db_session)
    assert result1.success is True
    assert result1.agent == "atlas"

    # Verify Architecture row in DB
    archs = db_session.query(Architecture).filter(Architecture.project_id == project.id).all()
    assert len(archs) == 1
    assert archs[0].architecture_style == "Modular Monolith"

    # Verify AgentActivity
    activity = db_session.query(AgentActivity).filter(
        AgentActivity.project_id == project.id,
        AgentActivity.agent_name == "atlas"
    ).first()
    assert activity is not None
    assert activity.status == "completed"

    # Second run (Idempotency check)
    updated_output = dict(VALID_ATLAS_OUTPUT)
    updated_output["architecture_summary"] = "Updated architecture summary from second execution."
    mock_agent.run.return_value = AgentResult(
        success=True,
        agent="atlas",
        source="real_llm",
        model="gemini-3.6-flash",
        output=updated_output,
        error=None,
        duration_ms=400.0
    )

    result2 = execute_atlas_for_project(project.id, db_session)
    assert result2.success is True

    # Check that row count is STILL exactly 1 (no duplicate rows)
    archs_after = db_session.query(Architecture).filter(Architecture.project_id == project.id).all()
    assert len(archs_after) == 1
    assert archs_after[0].architecture_summary == "Updated architecture summary from second execution."


def test_atlas_api_endpoints(client, monkeypatch):
    """Test POST /api/agents/run with atlas and GET /api/projects/{project_id}/architecture."""
    # Create project
    p_res = client.post(
        "/api/projects",
        json={"name": "Fintech Clearing House", "description": "High-throughput settlement engine."}
    )
    project_id = p_res.json()["id"]

    mock_result = AgentResult(
        success=True,
        agent="atlas",
        source="real_llm",
        model="gemini-3.6-flash",
        output=VALID_ATLAS_OUTPUT,
        error=None,
        duration_ms=620.0
    )

    import app.routers.agents as agents_router_module
    monkeypatch.setattr(
        agents_router_module,
        "execute_atlas_for_project",
        lambda project_id, db: mock_result
    )

    # 1. Run Atlas via router
    run_res = client.post(
        "/api/agents/run",
        json={"project_id": project_id, "agent": "atlas"}
    )
    assert run_res.status_code == 200
    assert run_res.json()["agent"] == "atlas"

    # 2. Get architecture when none exists returns 404
    get_res_empty = client.get(f"/api/projects/{project_id}/architecture")
    assert get_res_empty.status_code == 404

    # 3. Inject architecture record into DB
    monkeypatch.setattr(
        agents_router_module,
        "get_architecture_for_project",
        lambda project_id, db: Architecture(
            id=uuid.uuid4(),
            project_id=uuid.UUID(str(project_id)),
            created_at=datetime.now(timezone.utc),
            updated_at=datetime.now(timezone.utc),
            **VALID_ATLAS_OUTPUT
        )
    )

    get_res = client.get(f"/api/projects/{project_id}/architecture")
    assert get_res.status_code == 200
    data = get_res.json()
    assert data["architecture_style"] == "Modular Monolith"
    assert data["backend"]["framework"] == "FastAPI"
