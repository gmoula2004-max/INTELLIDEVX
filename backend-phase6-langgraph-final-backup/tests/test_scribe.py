import uuid
from unittest.mock import MagicMock
import pytest
from pydantic import ValidationError
from sqlalchemy.orm import Session

from app.agents.scribe import ScribeAgent
from app.ai.gemini_client import GeminiConfigurationError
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
from app.schemas.agent import (
    ScribeOutputSchema,
    SrsSectionItem,
    SrsSubsectionItem,
    RequirementTraceabilityItem,
    GlossaryItem,
    ReferenceItem,
    AgentResult
)
from app.services.scribe_service import (
    execute_scribe_for_project,
    get_srs_document_for_project,
    upsert_srs_document
)


def get_valid_scribe_payload():
    return {
        "document_title": "Enterprise Cloud Logistics Platform SRS",
        "document_version": "1.0.0",
        "document_status": "draft",
        "executive_summary": "Comprehensive Software Requirements Specification for Cloud Logistics Platform aligned with common IEEE/ISO/IEC 29148 practices.",
        "sections": [
            {
                "section_number": 1,
                "title": "Introduction",
                "purpose": "Define document purpose, conventions, and scope.",
                "content": "This document specifies the software requirements for the enterprise system.",
                "subsections": [
                    {"subsection_id": "1.1", "title": "Purpose", "content": "Detailed purpose description."}
                ]
            },
            {
                "section_number": 2,
                "title": "Product / System Overview",
                "purpose": "Provide high level perspective.",
                "content": "Overview of modular architecture and system integration.",
                "subsections": []
            },
            {
                "section_number": 3,
                "title": "Stakeholders and User Classes",
                "purpose": "Identify personas.",
                "content": "Stakeholders include Dispatchers, Fleet Managers, and Platform Admins.",
                "subsections": []
            },
            {
                "section_number": 4,
                "title": "Scope and System Context",
                "purpose": "Define boundaries.",
                "content": "In-scope vehicle telemetry and routing; out-of-scope manual customs clearing.",
                "subsections": []
            },
            {
                "section_number": 5,
                "title": "Functional Requirements",
                "purpose": "Detail behavioral specs.",
                "content": "Preserved functional specifications from Ada requirements engineering.",
                "subsections": []
            },
            {
                "section_number": 6,
                "title": "Non-Functional Requirements",
                "purpose": "Detail quality attributes.",
                "content": "Sub-second telemetry latency, 99.9% uptime, and TLS 1.3 encryption.",
                "subsections": []
            },
            {
                "section_number": 7,
                "title": "External Interface Requirements",
                "purpose": "Detail interfaces.",
                "content": "RESTful JSON APIs, OAuth2 authentication, and Webhooks.",
                "subsections": []
            },
            {
                "section_number": 8,
                "title": "System Architecture and Data Design",
                "purpose": "Synthesize design models.",
                "content": "Modular monolith topology with PostgreSQL relational persistence.",
                "subsections": []
            },
            {
                "section_number": 9,
                "title": "Security Requirements and Risk Considerations",
                "purpose": "Synthesize security posture.",
                "content": "STRIDE threat mitigations, RBAC permissions, and JWT token rotation.",
                "subsections": []
            },
            {
                "section_number": 10,
                "title": "Project Delivery Plan and Traceability",
                "purpose": "Detail roadmaps and matrices.",
                "content": "4 iterative sprints, 55 story points, and full lifecycle requirement mapping.",
                "subsections": []
            },
            {
                "section_number": 11,
                "title": "Appendices, Glossary and References",
                "purpose": "Define definitions and sources.",
                "content": "Technical acronyms, IEEE/ISO/IEC 29148 guidance, and repository pointers.",
                "subsections": []
            }
        ],
        "functional_requirements": [
            {"requirement_id": "REQ-001", "description": "The system shall ingest telemetry.", "priority": "high"}
        ],
        "non_functional_requirements": [
            {"category": "performance", "description": "Process telemetry within 500ms."}
        ],
        "stakeholder_summary": [
            {"role": "Dispatcher", "description": "Monitors fleet vehicles in real time."}
        ],
        "architecture_summary": {"pattern": "Modular Monolith", "components_count": 4},
        "database_summary": {"engine": "PostgreSQL", "tables_count": 5},
        "api_summary": {"base_url": "/api/v1", "endpoints_count": 8},
        "security_summary": {"score": 88.5, "risk_level": "low"},
        "project_plan_summary": {"methodology": "Agile Scrum", "sprints": 4, "total_story_points": 55},
        "requirement_traceability": [
            {
                "requirement_id": "REQ-001",
                "requirement_summary": "Ingest telemetry in real time.",
                "related_architecture_components": ["Telemetry Service"],
                "related_database_entities": ["telemetry_events"],
                "related_api_endpoints": ["POST /api/v1/telemetry"],
                "related_security_controls": ["Bearer Token Validation"],
                "related_project_tasks": ["TSK-001"],
                "notes": "Verified against sensor protocol."
            }
        ],
        "assumptions": ["Vehicles equipped with 4G LTE cellular modems."],
        "glossary": [
            {"term": "SRS", "definition": "Software Requirements Specification"},
            {"term": "WBS", "definition": "Work Breakdown Structure"}
        ],
        "references": [
            {"title": "IEEE/ISO/IEC 29148", "source_type": "standard", "description": "Systems and software engineering — Life cycle processes — Requirements engineering"}
        ],
        "document_markdown": """# Software Requirements Specification
## 1. Introduction
System overview and conventions.
## 2. Product / System Overview
System perspective and scope.
## 3. Stakeholders and User Classes
Fleet managers and operators.
## 4. Scope and System Context
System context and boundaries.
## 5. Functional Requirements
Telemetry and dispatching.
## 6. Non-Functional Requirements
Latency and availability.
## 7. External Interface Requirements
REST endpoints.
## 8. System Architecture and Data Design
Modular architecture and PostgreSQL.
## 9. Security Requirements and Risk Considerations
STRIDE threat analysis.
## 10. Project Delivery Plan and Traceability
4 sprints and traceability matrix.
## 11. Appendices, Glossary and References
Acronyms and standards.
"""
    }


# ===========================================================================
# 1. Pydantic Schema Validation Tests
# ===========================================================================

def test_scribe_output_schema_valid():
    payload = get_valid_scribe_payload()
    schema = ScribeOutputSchema.model_validate(payload)
    assert schema.document_title == "Enterprise Cloud Logistics Platform SRS"
    assert len(schema.sections) == 11
    assert schema.document_version == "1.0.0"
    assert schema.document_status == "draft"


def test_scribe_output_schema_missing_required():
    payload = get_valid_scribe_payload()
    del payload["document_title"]
    with pytest.raises(ValidationError):
        ScribeOutputSchema.model_validate(payload)


def test_scribe_output_schema_duplicate_sections():
    payload = get_valid_scribe_payload()
    payload["sections"].append({
        "section_number": 1,
        "title": "Duplicate Section",
        "purpose": "None",
        "content": "Duplicate",
        "subsections": []
    })
    with pytest.raises(ValidationError) as exc:
        ScribeOutputSchema.model_validate(payload)
    assert "Duplicate section_number" in str(exc.value)


def test_scribe_output_schema_duplicate_traceability():
    payload = get_valid_scribe_payload()
    payload["requirement_traceability"].append({
        "requirement_id": "REQ-001",
        "requirement_summary": "Another duplicate",
        "related_architecture_components": [],
        "related_database_entities": [],
        "related_api_endpoints": [],
        "related_security_controls": [],
        "related_project_tasks": []
    })
    with pytest.raises(ValidationError) as exc:
        ScribeOutputSchema.model_validate(payload)
    assert "Duplicate requirement_id" in str(exc.value)


def test_scribe_output_schema_duplicate_glossary():
    payload = get_valid_scribe_payload()
    payload["glossary"].append({"term": "srs", "definition": "Duplicate lowercase term"})
    with pytest.raises(ValidationError) as exc:
        ScribeOutputSchema.model_validate(payload)
    assert "Duplicate glossary term" in str(exc.value)


def test_scribe_output_schema_invalid_status():
    payload = get_valid_scribe_payload()
    payload["document_status"] = "published_unauthorized"
    with pytest.raises(ValidationError):
        ScribeOutputSchema.model_validate(payload)


def test_scribe_output_schema_invalid_version():
    payload = get_valid_scribe_payload()
    payload["document_version"] = "version-final"
    with pytest.raises(ValidationError) as exc:
        ScribeOutputSchema.model_validate(payload)
    assert "Expected semantic versioning" in str(exc.value)


# ===========================================================================
# 2. ScribeAgent Execution Tests
# ===========================================================================

def test_scribe_agent_success():
    payload = get_valid_scribe_payload()
    mock_client = MagicMock()
    mock_client.generate_structured_json.return_value = payload
    mock_client.model_name = "gemini-3.6-flash"

    agent = ScribeAgent(client=mock_client)
    res = agent.run({
        "project_name": "Logistics Platform",
        "description": "Automated freight management system.",
        "target_users": "Dispatchers"
    })

    assert res.success is True
    assert res.agent == "scribe"
    assert res.output["document_title"] == "Enterprise Cloud Logistics Platform SRS"
    assert len(res.output["sections"]) == 11


def test_scribe_agent_missing_project_name():
    agent = ScribeAgent(client=MagicMock())
    res = agent.run({"description": "Test description without project name"})
    assert res.success is False
    assert "Project name is required" in res.error


def test_scribe_agent_missing_description():
    agent = ScribeAgent(client=MagicMock())
    res = agent.run({"project_name": "Test Project"})
    assert res.success is False
    assert "Problem statement / description is required" in res.error


def test_scribe_agent_gemini_failure():
    mock_client = MagicMock()
    mock_client.generate_structured_json.side_effect = GeminiConfigurationError("API key missing")
    mock_client.model_name = "gemini-3.6-flash"

    agent = ScribeAgent(client=mock_client)
    res = agent.run({
        "project_name": "Test Project",
        "description": "Test Description"
    })
    assert res.success is False
    assert "API key missing" in res.error


# ===========================================================================
# 3. Prerequisite Validation Tests (404 & 400s)
# ===========================================================================

def test_execute_scribe_project_not_found(db_session: Session):
    random_id = uuid.uuid4()
    with pytest.raises(Exception) as exc:
        execute_scribe_for_project(project_id=random_id, db=db_session)
    assert "404" in str(exc.value)


def test_execute_scribe_missing_ada(db_session: Session):
    project = Project(id=uuid.uuid4(), name="P1", description="Desc")
    db_session.add(project)
    db_session.commit()

    with pytest.raises(Exception) as exc:
        execute_scribe_for_project(project_id=project.id, db=db_session)
    assert "Ada requirements are missing" in str(exc.value)


def test_execute_scribe_missing_iris(db_session: Session):
    project = Project(id=uuid.uuid4(), name="P2", description="Desc")
    db_session.add(project)
    db_session.commit()
    req = Requirement(id=uuid.uuid4(), project_id=project.id, text="The system shall route.", type="functional")
    db_session.add(req)
    db_session.commit()

    with pytest.raises(Exception) as exc:
        execute_scribe_for_project(project_id=project.id, db=db_session)
    assert "Iris quality analysis is missing" in str(exc.value)


def test_execute_scribe_missing_atlas(db_session: Session):
    project = Project(id=uuid.uuid4(), name="P3", description="Desc")
    db_session.add(project)
    db_session.commit()
    req = Requirement(id=uuid.uuid4(), project_id=project.id, text="The system shall route.", type="functional")
    db_session.add(req)
    db_session.commit()
    qa = QualityAnalysis(id=uuid.uuid4(), requirement_id=req.id, overall_score=90.0, completeness_score=90.0, clarity_score=90.0, ambiguity_score=10.0)
    db_session.add(qa)
    db_session.commit()

    with pytest.raises(Exception) as exc:
        execute_scribe_for_project(project_id=project.id, db=db_session)
    assert "Atlas architecture is missing" in str(exc.value)


def test_execute_scribe_missing_nova(db_session: Session):
    project = Project(id=uuid.uuid4(), name="P4", description="Desc")
    db_session.add(project)
    db_session.commit()
    req = Requirement(id=uuid.uuid4(), project_id=project.id, text="The system shall route.", type="functional")
    db_session.add(req)
    db_session.commit()
    qa = QualityAnalysis(id=uuid.uuid4(), requirement_id=req.id, overall_score=90.0, completeness_score=90.0, clarity_score=90.0, ambiguity_score=10.0)
    db_session.add(qa)
    arch = Architecture(id=uuid.uuid4(), project_id=project.id, architecture_style="Modular Monolith", architecture_pattern="Clean Architecture", architecture_summary="Architecture Overview")
    db_session.add(arch)
    db_session.commit()

    with pytest.raises(Exception) as exc:
        execute_scribe_for_project(project_id=project.id, db=db_session)
    assert "Nova database schema is missing" in str(exc.value)


def test_execute_scribe_missing_flux(db_session: Session):
    project = Project(id=uuid.uuid4(), name="P5", description="Desc")
    db_session.add(project)
    db_session.commit()
    req = Requirement(id=uuid.uuid4(), project_id=project.id, text="The system shall route.", type="functional")
    db_session.add(req)
    db_session.commit()
    qa = QualityAnalysis(id=uuid.uuid4(), requirement_id=req.id, overall_score=90.0, completeness_score=90.0, clarity_score=90.0, ambiguity_score=10.0)
    db_session.add(qa)
    arch = Architecture(id=uuid.uuid4(), project_id=project.id, architecture_style="Modular Monolith", architecture_pattern="Clean Architecture", architecture_summary="Architecture Overview")
    db_session.add(arch)
    schema = DatabaseSchema(id=uuid.uuid4(), project_id=project.id, database_type="PostgreSQL", schema_summary="DB Overview")
    db_session.add(schema)
    db_session.commit()

    with pytest.raises(Exception) as exc:
        execute_scribe_for_project(project_id=project.id, db=db_session)
    assert "Flux API specification is missing" in str(exc.value)


def test_execute_scribe_missing_sentinel(db_session: Session):
    project = Project(id=uuid.uuid4(), name="P6", description="Desc")
    db_session.add(project)
    db_session.commit()
    req = Requirement(id=uuid.uuid4(), project_id=project.id, text="The system shall route.", type="functional")
    db_session.add(req)
    db_session.commit()
    qa = QualityAnalysis(id=uuid.uuid4(), requirement_id=req.id, overall_score=90.0, completeness_score=90.0, clarity_score=90.0, ambiguity_score=10.0)
    db_session.add(qa)
    arch = Architecture(id=uuid.uuid4(), project_id=project.id, architecture_style="Modular Monolith", architecture_pattern="Clean Architecture", architecture_summary="Architecture Overview")
    db_session.add(arch)
    schema = DatabaseSchema(id=uuid.uuid4(), project_id=project.id, database_type="PostgreSQL", schema_summary="DB Overview")
    db_session.add(schema)
    api = ApiSpecification(id=uuid.uuid4(), project_id=project.id, api_style="REST", base_path="/api/v1", version="v1", api_summary="API Summary")
    db_session.add(api)
    db_session.commit()

    with pytest.raises(Exception) as exc:
        execute_scribe_for_project(project_id=project.id, db=db_session)
    assert "Sentinel security audit is missing" in str(exc.value)


def test_execute_scribe_missing_orion(db_session: Session):
    project = Project(id=uuid.uuid4(), name="P7", description="Desc")
    db_session.add(project)
    db_session.commit()
    req = Requirement(id=uuid.uuid4(), project_id=project.id, text="The system shall route.", type="functional")
    db_session.add(req)
    db_session.commit()
    qa = QualityAnalysis(id=uuid.uuid4(), requirement_id=req.id, overall_score=90.0, completeness_score=90.0, clarity_score=90.0, ambiguity_score=10.0)
    db_session.add(qa)
    arch = Architecture(id=uuid.uuid4(), project_id=project.id, architecture_style="Modular Monolith", architecture_pattern="Clean Architecture", architecture_summary="Architecture Overview")
    db_session.add(arch)
    schema = DatabaseSchema(id=uuid.uuid4(), project_id=project.id, database_type="PostgreSQL", schema_summary="DB Overview")
    db_session.add(schema)
    api = ApiSpecification(id=uuid.uuid4(), project_id=project.id, api_style="REST", base_path="/api/v1", version="v1", api_summary="API Summary")
    db_session.add(api)
    audit = SecurityAudit(id=uuid.uuid4(), project_id=project.id, security_score=85.0, risk_level="low", security_summary="Summary")
    db_session.add(audit)
    db_session.commit()

    with pytest.raises(Exception) as exc:
        execute_scribe_for_project(project_id=project.id, db=db_session)
    assert "Orion project plan is missing" in str(exc.value)


# ===========================================================================
# 4. Service Success, Persistence, & Atomic Upsert Tests
# ===========================================================================

def create_complete_upstream_project(db_session: Session) -> Project:
    project = Project(id=uuid.uuid4(), name="Logistics Engine", description="Real-time freight and routing platform.")
    db_session.add(project)
    db_session.commit()

    req = Requirement(id=uuid.uuid4(), project_id=project.id, text="The system shall track fleet units.", type="functional")
    db_session.add(req)
    db_session.commit()

    qa = QualityAnalysis(id=uuid.uuid4(), requirement_id=req.id, overall_score=95.0, completeness_score=95.0, clarity_score=95.0, ambiguity_score=5.0)
    db_session.add(qa)

    arch = Architecture(id=uuid.uuid4(), project_id=project.id, architecture_style="Modular Monolith", architecture_pattern="Event-Driven", architecture_summary="Microservice system")
    db_session.add(arch)

    schema = DatabaseSchema(id=uuid.uuid4(), project_id=project.id, database_type="PostgreSQL", schema_summary="Logistics tables")
    db_session.add(schema)

    api = ApiSpecification(id=uuid.uuid4(), project_id=project.id, api_style="REST", base_path="/api/v1", version="v1", api_summary="Logistics API")
    db_session.add(api)

    audit = SecurityAudit(id=uuid.uuid4(), project_id=project.id, security_score=90.0, risk_level="low", security_summary="Secure baseline")
    db_session.add(audit)

    plan = ProjectPlan(
        id=uuid.uuid4(),
        project_id=project.id,
        methodology="Agile Scrum",
        roadmap_summary="Roadmap",
        project_duration="8 weeks",
        team_size=5,
        project_summary="Agile execution"
    )
    db_session.add(plan)
    db_session.commit()
    return project


def test_execute_scribe_success_and_persistence(db_session: Session, monkeypatch):
    project = create_complete_upstream_project(db_session)
    payload = get_valid_scribe_payload()

    from app.agents.registry import agent_registry
    agent = agent_registry.get("scribe")
    monkeypatch.setattr(agent.client, "generate_structured_json", lambda prompt, system_instruction, temperature=0.2: payload)

    result = execute_scribe_for_project(project_id=project.id, db=db_session)
    assert result.success is True
    assert result.agent == "scribe"

    # Verify persistence
    doc = db_session.query(SrsDocument).filter(SrsDocument.project_id == project.id).first()
    assert doc is not None
    assert doc.document_title == "Enterprise Cloud Logistics Platform SRS"
    assert len(doc.sections) == 11
    assert len(doc.requirement_traceability) == 1

    # Verify AgentActivity logged completed
    activity = db_session.query(AgentActivity).filter(
        AgentActivity.project_id == project.id,
        AgentActivity.agent_name == "scribe"
    ).first()
    assert activity is not None
    assert activity.status == "completed"


def test_execute_scribe_idempotent_upsert(db_session: Session, monkeypatch):
    project = create_complete_upstream_project(db_session)
    payload = get_valid_scribe_payload()

    from app.agents.registry import agent_registry
    agent = agent_registry.get("scribe")
    monkeypatch.setattr(agent.client, "generate_structured_json", lambda prompt, system_instruction, temperature=0.2: payload)

    # First run (INSERT)
    res1 = execute_scribe_for_project(project_id=project.id, db=db_session)
    assert res1.success is True

    # Second run with modified title (UPDATE)
    payload2 = get_valid_scribe_payload()
    payload2["document_title"] = "Updated Logistics Platform SRS v2"
    monkeypatch.setattr(agent.client, "generate_structured_json", lambda prompt, system_instruction, temperature=0.2: payload2)

    res2 = execute_scribe_for_project(project_id=project.id, db=db_session)
    assert res2.success is True

    # Check that exactly ONE row exists
    docs = db_session.query(SrsDocument).filter(SrsDocument.project_id == project.id).all()
    assert len(docs) == 1
    assert docs[0].document_title == "Updated Logistics Platform SRS v2"


def test_execute_scribe_agent_activity_failed(db_session: Session, monkeypatch):
    project = create_complete_upstream_project(db_session)
    proj_id = project.id
    from app.agents.registry import agent_registry
    agent = agent_registry.get("scribe")

    def mock_fail(prompt, system_instruction, temperature=0.2):
        raise RuntimeError("Fatal LLM generation timeout")

    monkeypatch.setattr(agent.client, "generate_structured_json", mock_fail)

    res = execute_scribe_for_project(project_id=proj_id, db=db_session)
    assert res.success is False

    failed_act = db_session.query(AgentActivity).filter(
        AgentActivity.project_id == proj_id,
        AgentActivity.agent_name == "scribe",
        AgentActivity.status == "failed"
    ).first()
    assert failed_act is not None
    assert "Fatal LLM generation timeout" in failed_act.error


def test_get_srs_document_for_project_success_and_not_found(db_session: Session):
    project = create_complete_upstream_project(db_session)

    # Not found case
    with pytest.raises(Exception) as exc:
        get_srs_document_for_project(project_id=project.id, db=db_session)
    assert "404" in str(exc.value)

    # Persist and retrieve
    payload = get_valid_scribe_payload()
    upsert_srs_document(db=db_session, project_id=project.id, output_data=payload)
    db_session.commit()

    retrieved = get_srs_document_for_project(project_id=project.id, db=db_session)
    assert retrieved.document_title == "Enterprise Cloud Logistics Platform SRS"
    assert len(retrieved.sections) == 11


# ===========================================================================
# 5. Router Endpoints Tests
# ===========================================================================

def test_api_run_scribe_success(client, monkeypatch):
    # Setup project via API
    p_res = client.post("/api/projects", json={"name": "API Scribe Project", "description": "Fleet dispatch"})
    pid = p_res.json()["id"]

    mock_result = AgentResult(
        success=True,
        agent="scribe",
        source="real_llm",
        model="gemini-3.6-flash",
        output=get_valid_scribe_payload(),
        duration_ms=450.0
    )

    import app.routers.agents as agents_router_module
    monkeypatch.setattr(agents_router_module, "execute_scribe_for_project", lambda project_id, db: mock_result)

    response = client.post("/api/agents/run", json={"project_id": pid, "agent": "scribe"})
    assert response.status_code == 200
    data = response.json()
    assert data["success"] is True
    assert data["agent"] == "scribe"


def test_api_get_srs_document(client, monkeypatch):
    pid = str(uuid.uuid4())
    payload = get_valid_scribe_payload()

    mock_doc = MagicMock()
    mock_doc.id = uuid.uuid4()
    mock_doc.project_id = uuid.UUID(pid)
    mock_doc.document_title = payload["document_title"]
    mock_doc.document_version = payload["document_version"]
    mock_doc.document_status = payload["document_status"]
    mock_doc.executive_summary = payload["executive_summary"]
    mock_doc.sections = payload["sections"]
    mock_doc.functional_requirements = payload["functional_requirements"]
    mock_doc.non_functional_requirements = payload["non_functional_requirements"]
    mock_doc.stakeholder_summary = payload["stakeholder_summary"]
    mock_doc.architecture_summary = payload["architecture_summary"]
    mock_doc.database_summary = payload["database_summary"]
    mock_doc.api_summary = payload["api_summary"]
    mock_doc.security_summary = payload["security_summary"]
    mock_doc.project_plan_summary = payload["project_plan_summary"]
    mock_doc.requirement_traceability = payload["requirement_traceability"]
    mock_doc.assumptions = payload["assumptions"]
    mock_doc.glossary = payload["glossary"]
    mock_doc.references = payload["references"]
    mock_doc.document_markdown = payload["document_markdown"]
    from datetime import datetime, timezone
    mock_doc.created_at = datetime.now(timezone.utc)
    mock_doc.updated_at = datetime.now(timezone.utc)

    import app.routers.agents as agents_router_module
    monkeypatch.setattr(agents_router_module, "get_srs_document_for_project", lambda project_id, db: mock_doc)

    response = client.get(f"/api/projects/{pid}/srs")
    assert response.status_code == 200
    data = response.json()
    assert data["document_title"] == payload["document_title"]
    assert len(data["sections"]) == 11


# ===========================================================================
# 6. Markdown & Structure Consistency Tests
# ===========================================================================

def test_markdown_contains_all_11_sections():
    payload = get_valid_scribe_payload()
    md = payload["document_markdown"]
    for i in range(1, 12):
        assert f"## {i}." in md, f"Markdown missing Section ## {i}."


def test_markdown_and_structured_consistency():
    payload = get_valid_scribe_payload()
    schema = ScribeOutputSchema.model_validate(payload)
    # Verify section titles in structured object match section titles in markdown
    for s in schema.sections:
        assert str(s.section_number) in schema.document_markdown
        # Check title substring appears
        first_word = s.title.split()[0]
        assert first_word.lower() in schema.document_markdown.lower()
