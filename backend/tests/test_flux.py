import uuid
from datetime import datetime, timezone
import pytest
from pydantic import ValidationError
from unittest.mock import MagicMock

from app.models.project import Project
from app.models.requirement import Requirement
from app.models.architecture import Architecture
from app.models.database_schema import DatabaseSchema
from app.models.api_specification import ApiSpecification
from app.models.agent_activity import AgentActivity
from app.schemas.agent import FluxOutputSchema, EndpointItem, AgentResult
from app.agents.flux import FluxAgent
from app.services.flux_service import execute_flux_for_project, get_api_specification_for_project
from fastapi import HTTPException


VALID_FLUX_OUTPUT = {
    "api_style": "REST",
    "base_path": "/api",
    "version": "v1",
    "authentication": {
        "type": "Bearer Token",
        "mechanism": "JWT (JSON Web Token)",
        "header": "Authorization: Bearer <token>"
    },
    "authorization": {
        "model": "Role-Based Access Control (RBAC)",
        "roles": ["admin", "officer", "student", "recruiter"]
    },
    "endpoints": [
        {
            "method": "GET",
            "path": "/api/v1/students",
            "summary": "List student profiles",
            "description": "Retrieves a paginated list of registered student candidates with search filters.",
            "tags": ["Students"],
            "authentication_required": True,
            "authorization": {"roles": ["admin", "officer"]},
            "request_schema": None,
            "response_schema": "StudentListResponse",
            "status_codes": [200, 401, 403]
        },
        {
            "method": "POST",
            "path": "/api/v1/students",
            "summary": "Register new student",
            "description": "Registers a new student profile in the placement portal.",
            "tags": ["Students"],
            "authentication_required": True,
            "authorization": {"roles": ["admin"]},
            "request_schema": "CreateStudentRequest",
            "response_schema": "StudentDetailResponse",
            "status_codes": [201, 400, 401, 422]
        },
        {
            "method": "POST",
            "path": "/api/v1/placement-drives/{id}/applications",
            "summary": "Submit drive application",
            "description": "Enables an eligible student candidate to apply for an active placement drive.",
            "tags": ["Applications"],
            "authentication_required": True,
            "authorization": {"roles": ["student"]},
            "request_schema": "SubmitApplicationRequest",
            "response_schema": "ApplicationDetailResponse",
            "status_codes": [201, 400, 401, 403, 409]
        }
    ],
    "request_schemas": [
        {
            "name": "CreateStudentRequest",
            "description": "Request body for registering student",
            "fields": [
                {"name": "university_reg_no", "type": "string", "required": True},
                {"name": "full_name", "type": "string", "required": True},
                {"name": "cgpa", "type": "number", "required": True}
            ]
        },
        {
            "name": "SubmitApplicationRequest",
            "description": "Request body for submitting drive application",
            "fields": [
                {"name": "student_id", "type": "string (UUID)", "required": True}
            ]
        }
    ],
    "response_schemas": [
        {
            "name": "StudentListResponse",
            "description": "Paginated list of students",
            "fields": [
                {"name": "items", "type": "array of StudentDetailResponse"},
                {"name": "total", "type": "integer"}
            ]
        },
        {
            "name": "StudentDetailResponse",
            "description": "Single student entity response",
            "fields": [
                {"name": "id", "type": "string (UUID)"},
                {"name": "university_reg_no", "type": "string"},
                {"name": "full_name", "type": "string"},
                {"name": "cgpa", "type": "number"}
            ]
        },
        {
            "name": "ApplicationDetailResponse",
            "description": "Drive application detail response",
            "fields": [
                {"name": "id", "type": "string (UUID)"},
                {"name": "status", "type": "string"},
                {"name": "created_at", "type": "timestamp"}
            ]
        }
    ],
    "error_responses": [
        {
            "status_code": 400,
            "error": "BAD_REQUEST",
            "description": "Malformed request syntax or validation error"
        },
        {
            "status_code": 404,
            "error": "NOT_FOUND",
            "description": "Target entity was not found"
        },
        {
            "status_code": 409,
            "error": "CONFLICT",
            "description": "Duplicate resource creation attempt"
        }
    ],
    "security_considerations": [
        "Enforce TLS 1.3 across all client-server communication.",
        "Implement token bucket rate limiting on authentication and write endpoints.",
        "Strict input validation and sanitization using Pydantic DTOs."
    ],
    "api_summary": "Production RESTful API specification supporting the institutional placement lifecycle."
}


def test_flux_output_schema_valid():
    """Test FluxOutputSchema accepts valid API specification."""
    schema = FluxOutputSchema.model_validate(VALID_FLUX_OUTPUT)
    assert schema.api_style == "REST"
    assert len(schema.endpoints) == 3
    assert schema.endpoints[0].method == "GET"
    assert len(schema.request_schemas) == 2


def test_flux_output_schema_missing_fields():
    """Test FluxOutputSchema raises ValidationError when required fields are missing."""
    invalid_data = {
        "api_style": "REST"
        # missing api_summary, etc.
    }
    with pytest.raises(ValidationError):
        FluxOutputSchema.model_validate(invalid_data)


def test_flux_endpoint_invalid_method():
    """Test EndpointItem rejects invalid HTTP verbs."""
    with pytest.raises(ValidationError):
        EndpointItem(
            method="INVALID_VERB",
            path="/test",
            summary="test",
            description="test"
        )


def test_flux_agent_run_success():
    """Test FluxAgent.run with mocked Gemini client."""
    mock_client = MagicMock()
    mock_client.model_name = "gemini-3.6-flash"
    mock_client.generate_structured_json.return_value = VALID_FLUX_OUTPUT

    agent = FluxAgent(client=mock_client)
    res = agent.run({
        "project_name": "Campus Recruitment System",
        "description": "Automated recruitment portal for university students and corporate recruiters.",
        "target_users": "Students, Placement Officers, and Recruiters",
        "requirements": [{"type": "functional", "priority": "high", "text": "System shall manage placement drives."}],
        "architecture": {"architecture_style": "Modular Monolith"},
        "database_schema": {"database_type": "PostgreSQL", "tables": [{"name": "students"}]}
    })

    assert res.success is True
    assert res.agent == "flux"
    assert res.model == "gemini-3.6-flash"
    assert res.output["api_style"] == "REST"
    assert len(res.output["endpoints"]) == 3


def test_flux_agent_run_missing_context():
    """Test FluxAgent returns failure if project_name or description is missing."""
    mock_client = MagicMock()
    mock_client.model_name = "gemini-3.6-flash"
    agent = FluxAgent(client=mock_client)

    res1 = agent.run({"project_name": ""})
    assert res1.success is False
    assert "Project name is required" in res1.error

    res2 = agent.run({"project_name": "Test", "description": "  "})
    assert res2.success is False
    assert "Problem statement / description is required" in res2.error


def test_execute_flux_project_not_found(db_session):
    """Test execute_flux_for_project raises 404 when project does not exist."""
    random_id = uuid.uuid4()
    with pytest.raises(HTTPException) as exc_info:
        execute_flux_for_project(random_id, db_session)
    assert exc_info.value.status_code == 404


def test_execute_flux_missing_requirements(db_session):
    """Test execute_flux_for_project raises 400 when project has no Ada requirements."""
    project = Project(
        id=uuid.uuid4(),
        name="Empty Requirements Project",
        description="No requirements created yet.",
        created_at=datetime.now(timezone.utc)
    )
    db_session.add(project)
    db_session.commit()

    with pytest.raises(HTTPException) as exc_info:
        execute_flux_for_project(project.id, db_session)
    assert exc_info.value.status_code == 400
    assert "Ada requirements must exist" in exc_info.value.detail


def test_execute_flux_missing_architecture(db_session):
    """Test execute_flux_for_project raises 400 when project has no Atlas architecture."""
    project = Project(
        id=uuid.uuid4(),
        name="Missing Architecture Project",
        description="Requirements exist but Atlas has not run.",
        created_at=datetime.now(timezone.utc)
    )
    db_session.add(project)
    db_session.flush()

    req = Requirement(
        id=uuid.uuid4(),
        project_id=project.id,
        text="The system shall manage corporate campus recruitment drives.",
        type="functional",
        priority="high",
        created_at=datetime.now(timezone.utc)
    )
    db_session.add(req)
    db_session.commit()

    with pytest.raises(HTTPException) as exc_info:
        execute_flux_for_project(project.id, db_session)
    assert exc_info.value.status_code == 400
    assert "Atlas architecture must exist" in exc_info.value.detail


def test_execute_flux_missing_database_schema(db_session):
    """Test execute_flux_for_project raises 400 when project has no Nova database schema."""
    project = Project(
        id=uuid.uuid4(),
        name="Missing Database Schema Project",
        description="Architecture exists but Nova has not run.",
        created_at=datetime.now(timezone.utc)
    )
    db_session.add(project)
    db_session.flush()

    req = Requirement(
        id=uuid.uuid4(),
        project_id=project.id,
        text="The system shall manage corporate campus recruitment drives.",
        type="functional",
        priority="high",
        created_at=datetime.now(timezone.utc)
    )
    db_session.add(req)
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
        architecture_summary="Architecture summary",
        created_at=datetime.now(timezone.utc),
        updated_at=datetime.now(timezone.utc)
    )
    db_session.add(arch)
    db_session.commit()

    with pytest.raises(HTTPException) as exc_info:
        execute_flux_for_project(project.id, db_session)
    assert exc_info.value.status_code == 400
    assert "Nova database schema must exist" in exc_info.value.detail


def test_execute_flux_success_and_idempotency(db_session, monkeypatch):
    """
    Test execute_flux_for_project:
    1. Runs successfully and creates ApiSpecification row.
    2. Logs AgentActivity completed.
    3. Second run updates the existing ApiSpecification row (idempotent upsert, count remains 1).
    """
    project = Project(
        id=uuid.uuid4(),
        name="Enterprise Telematics Core",
        description="Fleet management and vehicle tracking platform.",
        created_at=datetime.now(timezone.utc)
    )
    db_session.add(project)
    db_session.flush()

    req = Requirement(
        id=uuid.uuid4(),
        project_id=project.id,
        text="The system shall ingest vehicle telemetry data.",
        type="functional",
        priority="high",
        created_at=datetime.now(timezone.utc)
    )
    db_session.add(req)
    db_session.flush()

    arch = Architecture(
        id=uuid.uuid4(),
        project_id=project.id,
        architecture_style="Modular Monolith",
        architecture_pattern="Clean Architecture",
        components=[{"name": "Telematics Service"}],
        services=[],
        frontend={},
        backend={"framework": "FastAPI"},
        database={"primary": "PostgreSQL"},
        external_integrations=[],
        technology_recommendations={},
        security_considerations=[],
        scalability_considerations=[],
        data_flow=[],
        architecture_summary="High-throughput telematics architecture.",
        created_at=datetime.now(timezone.utc),
        updated_at=datetime.now(timezone.utc)
    )
    db_session.add(arch)
    db_session.flush()

    schema = DatabaseSchema(
        id=uuid.uuid4(),
        project_id=project.id,
        database_type="PostgreSQL",
        tables=[{"name": "telemetry_records"}],
        relationships=[],
        indexes=[],
        constraints=[],
        normalization_notes=["3NF"],
        schema_summary="Relational database design for telematics records.",
        created_at=datetime.now(timezone.utc),
        updated_at=datetime.now(timezone.utc)
    )
    db_session.add(schema)
    db_session.commit()

    # Mock FluxAgent in registry
    from app.agents.registry import agent_registry
    mock_agent = MagicMock()
    mock_agent.client.model_name = "gemini-3.6-flash"
    mock_agent.run.return_value = AgentResult(
        success=True,
        agent="flux",
        source="real_llm",
        model="gemini-3.6-flash",
        output=VALID_FLUX_OUTPUT,
        error=None,
        duration_ms=480.0
    )
    monkeypatch.setattr(agent_registry, "get", lambda name: mock_agent if name == "flux" else agent_registry._agents[name])

    # First run (INSERT)
    result1 = execute_flux_for_project(project.id, db_session)
    assert result1.success is True
    assert result1.agent == "flux"

    # Verify ApiSpecification in DB
    specs = db_session.query(ApiSpecification).filter(ApiSpecification.project_id == project.id).all()
    assert len(specs) == 1
    assert specs[0].api_style == "REST"
    assert len(specs[0].endpoints) == 3

    # Verify AgentActivity
    activity = db_session.query(AgentActivity).filter(
        AgentActivity.project_id == project.id,
        AgentActivity.agent_name == "flux"
    ).first()
    assert activity is not None
    assert activity.status == "completed"

    # Second run (Idempotent UPDATE check)
    updated_output = dict(VALID_FLUX_OUTPUT)
    updated_output["api_summary"] = "UPDATED: API specification with enhanced WebSocket support and telemetry batch endpoints."
    mock_agent.run.return_value = AgentResult(
        success=True,
        agent="flux",
        source="real_llm",
        model="gemini-3.6-flash",
        output=updated_output,
        error=None,
        duration_ms=410.0
    )

    result2 = execute_flux_for_project(project.id, db_session)
    assert result2.success is True

    # Check that row count is STILL exactly 1 (no duplicate rows)
    specs_after = db_session.query(ApiSpecification).filter(ApiSpecification.project_id == project.id).all()
    assert len(specs_after) == 1
    assert specs_after[0].api_summary == "UPDATED: API specification with enhanced WebSocket support and telemetry batch endpoints."


def test_flux_api_endpoints(client, monkeypatch):
    """Test POST /api/agents/run with flux and GET /api/projects/{project_id}/api-specification."""
    p_res = client.post(
        "/api/projects",
        json={"name": "Fintech Clearing", "description": "High-throughput settlement APIs."}
    )
    project_id = p_res.json()["id"]

    mock_result = AgentResult(
        success=True,
        agent="flux",
        source="real_llm",
        model="gemini-3.6-flash",
        output=VALID_FLUX_OUTPUT,
        error=None,
        duration_ms=530.0
    )

    import app.routers.agents as agents_router_module
    monkeypatch.setattr(
        agents_router_module,
        "execute_flux_for_project",
        lambda project_id, db: mock_result
    )

    # 1. Run Flux via router
    run_res = client.post(
        "/api/agents/run",
        json={"project_id": project_id, "agent": "flux"}
    )
    assert run_res.status_code == 200
    assert run_res.json()["agent"] == "flux"

    # 2. Get api specification when none exists returns 404
    get_res_empty = client.get(f"/api/projects/{project_id}/api-specification")
    assert get_res_empty.status_code == 404

    # 3. Mock get_api_specification_for_project
    monkeypatch.setattr(
        agents_router_module,
        "get_api_specification_for_project",
        lambda project_id, db: ApiSpecification(
            id=uuid.uuid4(),
            project_id=uuid.UUID(str(project_id)),
            api_style="REST",
            base_path="/api",
            version="v1",
            authentication=VALID_FLUX_OUTPUT["authentication"],
            authorization=VALID_FLUX_OUTPUT["authorization"],
            endpoints=VALID_FLUX_OUTPUT["endpoints"],
            request_schemas=VALID_FLUX_OUTPUT["request_schemas"],
            response_schemas=VALID_FLUX_OUTPUT["response_schemas"],
            error_responses=VALID_FLUX_OUTPUT["error_responses"],
            security_considerations=VALID_FLUX_OUTPUT["security_considerations"],
            api_summary=VALID_FLUX_OUTPUT["api_summary"],
            created_at=datetime.now(timezone.utc),
            updated_at=datetime.now(timezone.utc)
        )
    )

    get_res = client.get(f"/api/projects/{project_id}/api-specification")
    assert get_res.status_code == 200
    data = get_res.json()
    assert data["api_style"] == "REST"
    assert len(data["endpoints"]) == 3
