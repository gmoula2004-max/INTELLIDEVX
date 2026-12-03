import uuid
from datetime import datetime, timezone
import pytest
from pydantic import ValidationError
from unittest.mock import MagicMock

from app.models.project import Project
from app.models.requirement import Requirement
from app.models.architecture import Architecture
from app.models.database_schema import DatabaseSchema
from app.models.agent_activity import AgentActivity
from app.schemas.agent import NovaOutputSchema, AgentResult
from app.agents.nova import NovaAgent
from app.services.nova_service import execute_nova_for_project, get_database_schema_for_project
from fastapi import HTTPException


VALID_NOVA_OUTPUT = {
    "database_type": "PostgreSQL",
    "tables": [
        {
            "name": "students",
            "description": "Stores institutional student demographic and academic records",
            "columns": [
                {
                    "name": "id",
                    "data_type": "UUID",
                    "nullable": False,
                    "default": "gen_random_uuid()",
                    "primary_key": True,
                    "unique": True
                },
                {
                    "name": "email",
                    "data_type": "VARCHAR(255)",
                    "nullable": False,
                    "default": None,
                    "primary_key": False,
                    "unique": True
                },
                {
                    "name": "cgpa",
                    "data_type": "NUMERIC(4,2)",
                    "nullable": False,
                    "default": "0.00",
                    "primary_key": False,
                    "unique": False
                }
            ],
            "primary_key": "id",
            "foreign_keys": [],
            "constraints": ["cgpa >= 0.00 AND cgpa <= 10.00"]
        },
        {
            "name": "placement_drives",
            "description": "Represents company recruitment drives",
            "columns": [
                {
                    "name": "id",
                    "data_type": "UUID",
                    "nullable": False,
                    "default": "gen_random_uuid()",
                    "primary_key": True,
                    "unique": True
                },
                {
                    "name": "company_name",
                    "data_type": "VARCHAR(255)",
                    "nullable": False,
                    "default": None,
                    "primary_key": False,
                    "unique": False
                }
            ],
            "primary_key": "id",
            "foreign_keys": [],
            "constraints": []
        }
    ],
    "relationships": [
        {
            "source_table": "students",
            "target_table": "placement_drives",
            "relationship_type": "many_to_many",
            "description": "Students apply to multiple placement drives"
        }
    ],
    "indexes": [
        {
            "table": "students",
            "columns": ["email"],
            "unique": True,
            "purpose": "Enforce fast unique lookup on student institutional email"
        }
    ],
    "constraints": [
        {
            "table": "students",
            "type": "CHECK",
            "description": "Valid CGPA range constraint"
        }
    ],
    "normalization_notes": [
        "Normalized to 3NF to eliminate insertion and deletion anomalies."
    ],
    "schema_summary": "Production relational schema supporting campus placement workflow with strict referential integrity."
}


def test_nova_output_schema_valid():
    """Test NovaOutputSchema accepts valid schema specification."""
    schema = NovaOutputSchema.model_validate(VALID_NOVA_OUTPUT)
    assert schema.database_type == "PostgreSQL"
    assert len(schema.tables) == 2
    assert schema.tables[0].columns[0].primary_key is True


def test_nova_output_schema_missing_fields():
    """Test NovaOutputSchema raises ValidationError when required fields are missing."""
    invalid_data = {
        "database_type": "PostgreSQL"
        # missing tables, relationships, schema_summary, etc.
    }
    with pytest.raises(ValidationError):
        NovaOutputSchema.model_validate(invalid_data)


def test_nova_agent_run_success():
    """Test NovaAgent.run with mocked Gemini client."""
    mock_client = MagicMock()
    mock_client.model_name = "gemini-3.6-flash"
    mock_client.generate_structured_json.return_value = VALID_NOVA_OUTPUT

    agent = NovaAgent(client=mock_client)
    res = agent.run({
        "project_name": "Campus Recruitment System",
        "description": "Automated recruitment portal for university students and corporate recruiters.",
        "target_users": "Students, Placement Officers, and Recruiters",
        "requirements": [{"type": "functional", "priority": "high", "text": "System shall manage placement drives."}],
        "architecture": {"architecture_style": "Modular Monolith", "database": {"primary": "PostgreSQL"}}
    })

    assert res.success is True
    assert res.agent == "nova"
    assert res.model == "gemini-3.6-flash"
    assert res.output["database_type"] == "PostgreSQL"
    assert len(res.output["tables"]) == 2


def test_nova_agent_run_missing_context():
    """Test NovaAgent returns failure if project_name or description is missing."""
    mock_client = MagicMock()
    mock_client.model_name = "gemini-3.6-flash"
    agent = NovaAgent(client=mock_client)

    res1 = agent.run({"project_name": ""})
    assert res1.success is False
    assert "Project name is required" in res1.error

    res2 = agent.run({"project_name": "Test", "description": "  "})
    assert res2.success is False
    assert "Problem statement / description is required" in res2.error


def test_execute_nova_project_not_found(db_session):
    """Test execute_nova_for_project raises 404 when project does not exist."""
    random_id = uuid.uuid4()
    with pytest.raises(HTTPException) as exc_info:
        execute_nova_for_project(random_id, db_session)
    assert exc_info.value.status_code == 404


def test_execute_nova_missing_requirements(db_session):
    """Test execute_nova_for_project raises 400 when project has no Ada requirements."""
    project = Project(
        id=uuid.uuid4(),
        name="Empty Requirements Project",
        description="No requirements created yet.",
        created_at=datetime.now(timezone.utc)
    )
    db_session.add(project)
    db_session.commit()

    with pytest.raises(HTTPException) as exc_info:
        execute_nova_for_project(project.id, db_session)
    assert exc_info.value.status_code == 400
    assert "has no requirements" in exc_info.value.detail


def test_execute_nova_missing_architecture(db_session):
    """Test execute_nova_for_project raises 400 when project has no Atlas architecture."""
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
        execute_nova_for_project(project.id, db_session)
    assert exc_info.value.status_code == 400
    assert "has no software architecture" in exc_info.value.detail


def test_execute_nova_success_and_idempotency(db_session, monkeypatch):
    """
    Test execute_nova_for_project:
    1. Runs successfully and creates DatabaseSchema row.
    2. Logs AgentActivity completed.
    3. Second run updates the existing DatabaseSchema row (idempotent upsert, count remains 1).
    """
    project = Project(
        id=uuid.uuid4(),
        name="Logistics Routing Core",
        description="Automated route optimization and vehicle telematics platform.",
        created_at=datetime.now(timezone.utc)
    )
    db_session.add(project)
    db_session.flush()

    req = Requirement(
        id=uuid.uuid4(),
        project_id=project.id,
        text="The system shall store vehicle telemetry data points.",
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
        components=[{"name": "Telematics Ingestion"}],
        services=[{"name": "Ingestion API"}],
        frontend={},
        backend={"framework": "FastAPI"},
        database={"primary": "PostgreSQL 18"},
        external_integrations=[],
        technology_recommendations={"language": "Python"},
        security_considerations=["TLS 1.3"],
        scalability_considerations=["Redis cache"],
        data_flow=[],
        architecture_summary="High-throughput telematics architecture.",
        created_at=datetime.now(timezone.utc),
        updated_at=datetime.now(timezone.utc)
    )
    db_session.add(arch)
    db_session.commit()

    # Mock NovaAgent in registry
    from app.agents.registry import agent_registry
    mock_agent = MagicMock()
    mock_agent.client.model_name = "gemini-3.6-flash"
    mock_agent.run.return_value = AgentResult(
        success=True,
        agent="nova",
        source="real_llm",
        model="gemini-3.6-flash",
        output=VALID_NOVA_OUTPUT,
        error=None,
        duration_ms=520.0
    )
    monkeypatch.setattr(agent_registry, "get", lambda name: mock_agent if name == "nova" else agent_registry._agents[name])

    # First run (INSERT)
    result1 = execute_nova_for_project(project.id, db_session)
    assert result1.success is True
    assert result1.agent == "nova"

    # Verify DatabaseSchema in DB
    schemas = db_session.query(DatabaseSchema).filter(DatabaseSchema.project_id == project.id).all()
    assert len(schemas) == 1
    assert schemas[0].database_type == "PostgreSQL"
    assert len(schemas[0].tables) == 2

    # Verify AgentActivity
    activity = db_session.query(AgentActivity).filter(
        AgentActivity.project_id == project.id,
        AgentActivity.agent_name == "nova"
    ).first()
    assert activity is not None
    assert activity.status == "completed"

    # Second run (Idempotent UPDATE check)
    updated_output = dict(VALID_NOVA_OUTPUT)
    updated_output["schema_summary"] = "UPDATED: Enhanced database design with partitioning strategy."
    mock_agent.run.return_value = AgentResult(
        success=True,
        agent="nova",
        source="real_llm",
        model="gemini-3.6-flash",
        output=updated_output,
        error=None,
        duration_ms=410.0
    )

    result2 = execute_nova_for_project(project.id, db_session)
    assert result2.success is True

    # Check that row count is STILL exactly 1 (no duplicate rows)
    schemas_after = db_session.query(DatabaseSchema).filter(DatabaseSchema.project_id == project.id).all()
    assert len(schemas_after) == 1
    assert schemas_after[0].schema_summary == "UPDATED: Enhanced database design with partitioning strategy."


def test_nova_api_endpoints(client, monkeypatch):
    """Test POST /api/agents/run with nova and GET /api/projects/{project_id}/database-schema."""
    p_res = client.post(
        "/api/projects",
        json={"name": "Fintech Ledger", "description": "Double-entry accounting and ledgering engine."}
    )
    project_id = p_res.json()["id"]

    mock_result = AgentResult(
        success=True,
        agent="nova",
        source="real_llm",
        model="gemini-3.6-flash",
        output=VALID_NOVA_OUTPUT,
        error=None,
        duration_ms=580.0
    )

    import app.routers.agents as agents_router_module
    monkeypatch.setattr(
        agents_router_module,
        "execute_nova_for_project",
        lambda project_id, db: mock_result
    )

    # 1. Run Nova via router
    run_res = client.post(
        "/api/agents/run",
        json={"project_id": project_id, "agent": "nova"}
    )
    assert run_res.status_code == 200
    assert run_res.json()["agent"] == "nova"

    # 2. Get database schema when none exists returns 404
    get_res_empty = client.get(f"/api/projects/{project_id}/database-schema")
    assert get_res_empty.status_code == 404

    # 3. Mock get_database_schema_for_project
    monkeypatch.setattr(
        agents_router_module,
        "get_database_schema_for_project",
        lambda project_id, db: DatabaseSchema(
            id=uuid.uuid4(),
            project_id=uuid.UUID(str(project_id)),
            database_type="PostgreSQL",
            tables=VALID_NOVA_OUTPUT["tables"],
            relationships=VALID_NOVA_OUTPUT["relationships"],
            indexes=VALID_NOVA_OUTPUT["indexes"],
            constraints=VALID_NOVA_OUTPUT["constraints"],
            normalization_notes=VALID_NOVA_OUTPUT["normalization_notes"],
            schema_summary=VALID_NOVA_OUTPUT["schema_summary"],
            created_at=datetime.now(timezone.utc),
            updated_at=datetime.now(timezone.utc)
        )
    )

    get_res = client.get(f"/api/projects/{project_id}/database-schema")
    assert get_res.status_code == 200
    data = get_res.json()
    assert data["database_type"] == "PostgreSQL"
    assert len(data["tables"]) == 2


def test_er_diagram_contract_and_cardinality(client, monkeypatch):
    """
    Test ER Diagram requirements:
    1. Schema contains tables with columns, primary key, and foreign key definitions.
    2. Relationships contain source_table, target_table, and cardinality relationship_type.
    3. Tables and FK connections match backend contract for ERDiagram rendering.
    """
    project_id = uuid.uuid4()
    mock_schema = DatabaseSchema(
        id=uuid.uuid4(),
        project_id=project_id,
        database_type="PostgreSQL 18",
        tables=[
            {
                "name": "accounts",
                "description": "User accounts table",
                "columns": [
                    {"name": "id", "data_type": "UUID", "primary_key": True, "nullable": False},
                    {"name": "email", "data_type": "VARCHAR(255)", "primary_key": False, "nullable": False}
                ],
                "primary_key": "id",
                "foreign_keys": []
            },
            {
                "name": "orders",
                "description": "Customer transactions table",
                "columns": [
                    {"name": "id", "data_type": "UUID", "primary_key": True, "nullable": False},
                    {"name": "account_id", "data_type": "UUID", "primary_key": False, "nullable": False},
                    {"name": "total_amount", "data_type": "NUMERIC(10,2)", "primary_key": False, "nullable": False}
                ],
                "primary_key": "id",
                "foreign_keys": [
                    {"column": "account_id", "references_table": "accounts", "references_column": "id"}
                ]
            }
        ],
        relationships=[
            {
                "source_table": "accounts",
                "target_table": "orders",
                "relationship_type": "one_to_many",
                "description": "Account places multiple orders"
            }
        ],
        indexes=[],
        constraints=[],
        normalization_notes=["3NF normalized"],
        schema_summary="ER Diagram test schema",
        created_at=datetime.now(timezone.utc),
        updated_at=datetime.now(timezone.utc)
    )

    import app.routers.agents as agents_router_module
    monkeypatch.setattr(
        agents_router_module,
        "get_database_schema_for_project",
        lambda project_id, db: mock_schema if project_id == project_id else None
    )

    res = client.get(f"/api/projects/{project_id}/database-schema")
    assert res.status_code == 200
    data = res.json()

    # Verify table count and columns for ER Diagram
    assert len(data["tables"]) == 2
    table_names = [t["name"] for t in data["tables"]]
    assert "accounts" in table_names
    assert "orders" in table_names

    # Verify PK on accounts and orders
    accounts_tbl = next(t for t in data["tables"] if t["name"] == "accounts")
    assert any(c["primary_key"] is True and c["name"] == "id" for c in accounts_tbl["columns"])

    # Verify FK on orders referencing accounts
    orders_tbl = next(t for t in data["tables"] if t["name"] == "orders")
    assert len(orders_tbl["foreign_keys"]) == 1
    fk = orders_tbl["foreign_keys"][0]
    assert fk["column"] == "account_id"
    assert fk["references_table"] == "accounts"
    assert fk["references_column"] == "id"

    # Verify relationship and cardinality
    assert len(data["relationships"]) == 1
    rel = data["relationships"][0]
    assert rel["source_table"] == "accounts"
    assert rel["target_table"] == "orders"
    assert rel["relationship_type"] == "one_to_many"


def test_er_diagram_project_isolation(client, monkeypatch):
    """Test project isolation: Project A schema must never be returned for Project B."""
    proj_a = uuid.uuid4()
    proj_b = uuid.uuid4()

    mock_schema_a = DatabaseSchema(
        id=uuid.uuid4(),
        project_id=proj_a,
        database_type="PostgreSQL 18",
        tables=[{"name": "proj_a_table", "columns": [], "foreign_keys": []}],
        relationships=[],
        indexes=[],
        constraints=[],
        normalization_notes=[],
        schema_summary="Project A schema",
        created_at=datetime.now(timezone.utc),
        updated_at=datetime.now(timezone.utc)
    )

    def mock_get_schema(project_id, db):
        if project_id == proj_a:
            return mock_schema_a
        raise HTTPException(status_code=404, detail="Database schema not found for this project")

    import app.routers.agents as agents_router_module
    monkeypatch.setattr(
        agents_router_module,
        "get_database_schema_for_project",
        mock_get_schema
    )

    # Project A has schema
    res_a = client.get(f"/api/projects/{proj_a}/database-schema")
    assert res_a.status_code == 200
    assert res_a.json()["tables"][0]["name"] == "proj_a_table"

    # Project B has no schema -> 404
    res_b = client.get(f"/api/projects/{proj_b}/database-schema")
    assert res_b.status_code == 404

