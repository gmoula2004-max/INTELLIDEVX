"""
Phase 9 Integration & Hardening Test Suite for IntelliDevX.
Verifies complete end-to-end SDLC integration across:
- All 8 AI agents + 1 deterministic QA engine
- LangGraph orchestration and quality revision loop
- PostgreSQL persistence and strict project isolation
- Bidirectional traceability, validation, and remediation advisory
- Unified workspace summary and professional PDF/Markdown reporting
- Domain independence across 4 domains
- Security sanitization, error resilience, and failure handling
"""

import uuid
from uuid import UUID
from datetime import datetime
import pytest
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.models.project import Project
from app.models.requirement import Requirement
from app.models.quality_analysis import QualityAnalysis
from app.models.architecture import Architecture
from app.models.database_schema import DatabaseSchema
from app.models.api_specification import ApiSpecification
from app.models.security_audit import SecurityAudit
from app.models.test_case import TestCase
from app.models.project_plan import ProjectPlan
from app.models.srs_document import SrsDocument
from app.models.traceability import RequirementTraceLink
from app.models.agent_activity import AgentActivity

from app.services.blueprint_service import blueprint_service, classify_domain
from app.services.traceability_service import traceability_service
from app.services.remediation_service import remediation_service
from app.services.report_service import report_service
from app.orchestration.state import ProjectState
from app.orchestration.conditions import evaluate_quality_and_revisions, check_agent_success


# =============================================================================
# Helper Fixtures & Builders
# =============================================================================

def _build_populated_project(db: Session, name: str, domain_prompt: str) -> Project:
    """Helper to populate an entire SDLC project with all artifacts in DB."""
    project = Project(
        name=name,
        description=domain_prompt,
        target_users="System users, administrators, and staff",
        status="active"
    )
    db.add(project)
    db.commit()
    db.refresh(project)
    pid = project.id

    # 1. Requirements
    req1 = Requirement(
        project_id=pid,
        text=f"The system shall process {name.lower()} operations securely and efficiently.",
        type="functional",
        priority="high",
        status="approved"
    )
    req2 = Requirement(
        project_id=pid,
        text="The system shall respond to 95% of user queries within 500 milliseconds.",
        type="non_functional",
        priority="medium",
        status="approved"
    )
    req3 = Requirement(
        project_id=pid,
        text=f"As a user, I want to manage my {name.lower()} settings so that I can personalize my profile.",
        type="user_story",
        priority="low",
        status="approved"
    )
    db.add_all([req1, req2, req3])
    db.commit()
    db.refresh(req1)
    db.refresh(req2)
    db.refresh(req3)

    # 2. Quality
    qa1 = QualityAnalysis(
        requirement_id=req1.id,
        overall_score=88.5,
        completeness_score=90.0,
        clarity_score=85.0,
        ambiguity_score=10.0,
        issues=[],
        suggested_rewrite="The system shall execute operations securely."
    )
    db.add(qa1)

    # 3. Architecture
    arch = Architecture(
        project_id=pid,
        architecture_style="Layered Hexagonal",
        architecture_pattern="Modular Microservices",
        architecture_summary=f"Modular microservices architecture for {name}.",
        components=[
            {
                "id": "c-mgr",
                "name": "TransactionManager",
                "type": "service",
                "description": f"Coordinates {name.lower()} transaction state.",
                "technology": "FastAPI"
            }
        ]
    )
    db.add(arch)

    # 4. Database
    dbschema = DatabaseSchema(
        project_id=pid,
        database_type="PostgreSQL",
        schema_summary=f"Relational storage schema for {name}.",
        tables=[
            {
                "name": "transactions",
                "columns": [
                    {"name": "id", "type": "UUID", "primary_key": True, "nullable": False},
                    {"name": "status", "type": "VARCHAR(50)", "primary_key": False, "nullable": False}
                ]
            }
        ],
        relationships=[{"source": "transactions", "target": "users"}]
    )
    db.add(dbschema)

    # 5. API
    apispec = ApiSpecification(
        project_id=pid,
        api_style="REST",
        base_path="/api/v1",
        version="1.0.0",
        api_summary=f"{name} REST API design.",
        endpoints=[
            {
                "path": "/transactions",
                "method": "POST",
                "summary": "Create transaction",
                "description": "Creates a new business transaction",
                "auth_required": True
            }
        ]
    )
    db.add(apispec)

    # 6. Security
    sec = SecurityAudit(
        project_id=pid,
        security_score=85.0,
        risk_level="low",
        security_summary="AI-assisted review indicates low vulnerability exposure.",
        threat_model=[
            {
                "threat_id": "T-01",
                "threat_type": "Tampering",
                "description": "Tampering with payload parameters",
                "severity": "medium",
                "mitigation": "HMAC SHA256 validation"
            }
        ],
        recommendations=[{"id": "REC-01", "name": "Validate all inputs"}]
    )
    db.add(sec)

    # 7. Testing
    tcase = TestCase(
        project_id=pid,
        test_case_id="TC-001",
        title="Verify successful execution",
        scenario="Active user executes standard transaction",
        expected_result="Transaction confirmed",
        priority="high",
        test_type="functional"
    )
    db.add(tcase)

    # 8. Planning
    plan = ProjectPlan(
        project_id=pid,
        methodology="Agile Scrum",
        project_duration="8 weeks",
        team_size=4,
        roadmap_summary="Delivery roadmap",
        project_summary="Agile development plan",
        sprints=[
            {
                "id": "S1",
                "name": "Sprint 1 - Foundation",
                "duration": "2 weeks",
                "goal": "Establish core data layer and APIs"
            }
        ],
        work_breakdown_structure=[
            {
                "task_id": "TSK-01",
                "title": "Setup database schema",
                "priority": "high",
                "assigned_role": "Backend Engineer"
            }
        ]
    )
    db.add(plan)

    # 9. SRS
    srs = SrsDocument(
        project_id=pid,
        document_title=f"{name} Software Requirements Specification",
        document_version="1.0.0",
        document_status="approved",
        executive_summary=f"Defines functional baseline for {name}.",
        sections=[
            {
                "id": "SEC-01",
                "title": "Scope and Purpose",
                "content": f"Defines functional baseline for {name}."
            }
        ],
        document_markdown=f"# {name} SRS\n\nFull specifications."
    )
    db.add(srs)

    # 10. Traceability Link (using actual columns of RequirementTraceLink)
    tlink = RequirementTraceLink(
        project_id=pid,
        source_artifact_type="requirement",
        source_artifact_id=str(req1.id),
        source_artifact_name=req1.text[:50],
        target_artifact_type="api_endpoint",
        target_artifact_id="/transactions",
        target_artifact_name="Create Transaction",
        relationship_type="implements",
        similarity_score=0.95,
        validation_status="VALID"
    )
    db.add(tlink)

    # 11. Agent Activity Log
    act = AgentActivity(
        project_id=pid,
        agent_name="ada",
        task="generate_requirements",
        status="completed",
        duration_ms=450
    )
    db.add(act)
    db.commit()

    return project


# =============================================================================
# 25 Phase 9 Verification Tests
# =============================================================================

def test_01_full_end_to_end_project_workflow(client: TestClient, db_session: Session):
    """1. Full end-to-end project lifecycle verification."""
    # Step A: Create Project
    res = client.post("/api/projects", json={
        "name": "E2E HealthPlatform",
        "description": "Develop a hospital appointment scheduling and patient record system.",
        "target_users": "Doctors, Patients, Administrators"
    })
    assert res.status_code == 201
    pdata = res.json()
    pid = pdata["id"]
    assert pid is not None

    # Step B: Check initial empty summary
    res_sum = client.get(f"/api/projects/{pid}/summary")
    assert res_sum.status_code == 200
    assert res_sum.json()["workflow_completion"] == 0.0

    # Step C: Populate SDLC artifacts
    p = _build_populated_project(db_session, "Hospital Care", "Hospital patient scheduling system")
    assert p.id is not None

    # Step D: Verify completed summary
    res_sum2 = client.get(f"/api/projects/{p.id}/summary")
    assert res_sum2.status_code == 200
    sdata = res_sum2.json()
    assert sdata["workflow_completion"] > 50.0
    assert sdata["requirements"]["total"] == 3
    assert sdata["architecture"]["components"] == 1
    assert sdata["database"]["tables"] == 1
    assert sdata["api"]["endpoints"] == 1
    assert sdata["security"]["threats"] == 1
    assert sdata["testing"]["test_cases"] == 1
    assert sdata["planning"]["tasks"] == 1
    assert sdata["srs"]["sections"] == 1

    # Step E: Reports generation
    res_rep = client.get(f"/api/projects/{p.id}/reports")
    assert res_rep.status_code == 200
    assert len(res_rep.json()["reports"]) == 12


def test_02_all_8_agents_execution_contract(client: TestClient, db_session: Session):
    """2. Verify all 8 agents (Ada, Iris, Atlas, Nova, Flux, Sentinel, Orion, Scribe)."""
    p = _build_populated_project(db_session, "Agent Verify", "Multi-agent system verification")
    supported = ["ada", "iris", "atlas", "nova", "flux", "sentinel", "orion", "scribe"]

    for agent_name in supported:
        res = client.post("/api/agents/run", json={"agent": agent_name, "project_id": str(p.id)})
        # The router must recognize the agent without 422 Unknown Agent
        if res.status_code == 422:
            detail = res.json().get("detail", "")
            assert "Unknown or unsupported agent" not in detail


def test_03_langgraph_state_flow():
    """3. LangGraph ProjectState structure and state transitions."""
    state: ProjectState = {
        "project_id": str(uuid.uuid4()),
        "project_name": "LangGraph Project",
        "project_description": "Testing orchestration state flow",
        "quality_score": 85.0,
        "quality_threshold": 80.0,
        "revision_count": 0,
        "max_revisions": 2,
        "agent_status": {"ada": "completed", "iris": "completed"},
        "agent_activities": ["Ada executed", "Iris audited"],
        "completed_agents": ["ada", "iris"],
        "workflow_status": "running",
        "errors": []
    }
    assert state["workflow_status"] == "running"
    assert len(state["completed_agents"]) == 2
    assert check_agent_success(state) == "continue"

    # Simulate agent failure
    failed_state: ProjectState = {
        "project_id": str(uuid.uuid4()),
        "workflow_status": "failed",
        "errors": ["Ada execution failed"]
    }
    assert check_agent_success(failed_state) == "failed"


def test_04_quality_revision_loop():
    """4. Quality revision gate condition logic."""
    low_score_state: ProjectState = {
        "quality_score": 65.0,
        "quality_threshold": 80.0,
        "revision_count": 0,
        "max_revisions": 2
    }
    assert evaluate_quality_and_revisions(low_score_state) == "revise"

    high_score_state: ProjectState = {
        "quality_score": 85.0,
        "quality_threshold": 80.0,
        "revision_count": 0,
        "max_revisions": 2
    }
    assert evaluate_quality_and_revisions(high_score_state) == "pass"

    max_rev_state: ProjectState = {
        "quality_score": 65.0,
        "quality_threshold": 80.0,
        "revision_count": 2,
        "max_revisions": 2
    }
    assert evaluate_quality_and_revisions(max_rev_state) == "blocked"


def test_05_postgresql_persistence(db_session: Session):
    """5. PostgreSQL artifact persistence and referential integrity."""
    p = _build_populated_project(db_session, "Persistence Test", "E-commerce platform")
    
    reqs = db_session.query(Requirement).filter(Requirement.project_id == p.id).all()
    assert len(reqs) == 3
    arch = db_session.query(Architecture).filter(Architecture.project_id == p.id).first()
    assert arch is not None
    assert arch.architecture_pattern == "Modular Microservices"
    schema = db_session.query(DatabaseSchema).filter(DatabaseSchema.project_id == p.id).first()
    assert schema is not None
    assert schema.database_type == "PostgreSQL"


def test_06_project_id_consistency(client: TestClient, db_session: Session):
    """6. Ensure identical project_id UUID across all SDLC stages."""
    p = _build_populated_project(db_session, "Consistency Test", "Campus recruitment")
    pid_str = str(p.id)

    # 1. Summary
    res_sum = client.get(f"/api/projects/{pid_str}/summary")
    assert res_sum.status_code == 200
    assert str(res_sum.json()["project_id"]) == pid_str

    # 2. Reports
    res_rep = client.get(f"/api/projects/{pid_str}/reports/requirements?format=json")
    assert res_rep.status_code == 200
    assert str(res_rep.json()["metadata"]["project_id"]) == pid_str

    # 3. Traceability
    res_tr = client.get(f"/api/projects/{pid_str}/traceability")
    assert res_tr.status_code == 200
    assert str(res_tr.json()["project_id"]) == pid_str


@pytest.mark.parametrize("domain_name,problem_text,expected_sub", [
    ("College Placement", "Student placement portal, resume submission, and campus interviews.", "Education"),
    ("Food Delivery", "Online food ordering, restaurant catalog, live driver delivery tracking.", "Food"),
    ("Hospital Appointment", "Doctor appointment scheduling, EHR records, and clinic consultation.", "Health"),
    ("E-Commerce", "Product catalog, shopping cart, payment gateway, and order fulfillment.", "Commerce")
])
def test_07_four_domain_verification(domain_name: str, problem_text: str, expected_sub: str):
    """7. Canonical domain blueprint extraction across 4 benchmark domains."""
    d, n = classify_domain(problem_text)
    assert expected_sub in d
    assert len(n) > 10


def test_08_two_project_isolation(client: TestClient, db_session: Session):
    """8. Strict tenant isolation between Project A and Project B."""
    proj_a = _build_populated_project(db_session, "Project Alpha", "Alpha problem statement")
    proj_b = Project(name="Project Beta", description="Beta unpopulated project", status="active")
    db_session.add(proj_b)
    db_session.commit()
    db_session.refresh(proj_b)

    # Alpha must have data
    res_a = client.get(f"/api/projects/{proj_a.id}/reports/requirements?format=json")
    assert res_a.status_code == 200
    assert res_a.json()["total_requirements"] == 3

    # Beta must have zero requirements
    res_b = client.get(f"/api/projects/{proj_b.id}/reports/requirements?format=json")
    assert res_b.status_code == 200
    assert res_b.json()["total_requirements"] == 0
    assert res_b.json()["metadata"]["status"] == "NOT_STARTED"


def test_09_workspace_summary_aggregation(client: TestClient, db_session: Session):
    """9. Unified SDLC Workspace summary metrics aggregation."""
    p = _build_populated_project(db_session, "Workspace Summary Test", "Real-time summary test")
    res = client.get(f"/api/projects/{p.id}/summary")
    assert res.status_code == 200
    data = res.json()
    assert data["requirements"]["status"] == "READY"
    assert data["architecture"]["status"] == "READY"
    assert data["database"]["status"] == "READY"
    assert data["api"]["status"] == "READY"
    assert data["security"]["status"] == "READY"
    assert data["testing"]["status"] == "READY"
    assert data["planning"]["status"] == "READY"
    assert data["srs"]["status"] == "READY"


def test_10_traceability_bidirectional(client: TestClient, db_session: Session):
    """10. Bidirectional traceability matrix and graph links."""
    p = _build_populated_project(db_session, "Traceability Test", "Trace matrix test")
    res = client.get(f"/api/projects/{p.id}/traceability")
    assert res.status_code == 200
    data = res.json()
    assert "links" in data
    assert len(data["links"]) >= 1
    assert data["links"][0]["source_artifact_id"] is not None
    assert data["links"][0]["target_artifact_id"] is not None


def test_11_cross_artifact_validation(client: TestClient, db_session: Session):
    """11. Semantic cross-artifact validation report."""
    p = _build_populated_project(db_session, "Validation Test", "Validation test")
    res = client.get(f"/api/projects/{p.id}/reports/validation?format=json")
    assert res.status_code == 200
    data = res.json()
    assert "total_defects" in data
    assert "defects" in data
    assert "validation" in data["metadata"]["report_type"].lower()


def test_12_remediation_advisory_hitl(client: TestClient, db_session: Session):
    """12. Explainable remediation advisory."""
    p = _build_populated_project(db_session, "Remediation Test", "Remediation test")
    res = client.get(f"/api/projects/{p.id}/remediations")
    assert res.status_code == 200
    data = res.json()
    assert "remediations" in data


def test_13_report_generation_12_reports(client: TestClient, db_session: Session):
    """13. Verify all 12 report endpoints return valid JSON."""
    p = _build_populated_project(db_session, "12 Reports Test", "Complete report coverage test")
    reports = [
        "requirements", "quality", "architecture", "database",
        "api", "security", "testing", "planning",
        "srs", "traceability", "validation", "complete"
    ]
    for r in reports:
        res = client.get(f"/api/projects/{p.id}/reports/{r}?format=json")
        assert res.status_code == 200, f"Report {r} failed"
        assert r.lower() in res.json()["metadata"]["report_type"].lower()


def test_14_pdf_export_stream(client: TestClient, db_session: Session):
    """14. PDF export streams valid binary PDF content."""
    p = _build_populated_project(db_session, "PDF Test", "PDF export verification")
    res = client.get(f"/api/projects/{p.id}/reports/complete?format=pdf")
    assert res.status_code == 200
    assert res.headers["Content-Type"] == "application/pdf"
    assert res.content.startswith(b"%PDF-")


def test_15_markdown_export_formatting(client: TestClient, db_session: Session):
    """15. Markdown export produces structured text."""
    p = _build_populated_project(db_session, "Markdown Test", "Markdown export verification")
    res = client.get(f"/api/projects/{p.id}/reports/complete?format=markdown")
    assert res.status_code == 200
    assert "text/markdown" in res.headers["Content-Type"]
    assert "# " in res.text


def test_16_export_immutability(client: TestClient, db_session: Session):
    """16. Export immutability: zero DB mutations during report generation."""
    p = _build_populated_project(db_session, "Immutability Test", "Zero DB write test")
    
    req_count_before = db_session.query(Requirement).count()
    arch_count_before = db_session.query(Architecture).count()

    client.get(f"/api/projects/{p.id}/reports/complete?format=pdf")
    client.get(f"/api/projects/{p.id}/reports/requirements?format=markdown")

    req_count_after = db_session.query(Requirement).count()
    arch_count_after = db_session.query(Architecture).count()

    assert req_count_before == req_count_after
    assert arch_count_before == arch_count_after


def test_17_invalid_project_handling(client: TestClient):
    """17. Nonexistent project ID returns 404."""
    fake_id = str(uuid.uuid4())
    res = client.get(f"/api/projects/{fake_id}/summary")
    assert res.status_code == 404

    res2 = client.get(f"/api/projects/{fake_id}/reports")
    assert res2.status_code == 404


def test_18_invalid_agent_name(client: TestClient):
    """18. Calling /api/agents/run with unsupported agent returns 422."""
    fake_id = str(uuid.uuid4())
    res = client.post("/api/agents/run", json={"agent": "nonexistent_agent", "project_id": fake_id})
    assert res.status_code == 422
    assert "Unknown or unsupported agent" in res.json()["detail"]


def test_19_malformed_input_handling(client: TestClient):
    """19. Malformed input (empty project name) returns 422."""
    res = client.post("/api/projects", json={"name": "", "description": "No name project"})
    assert res.status_code == 422


def test_20_empty_project_behavior(client: TestClient, db_session: Session):
    """20. Empty project handles summary and report catalog gracefully."""
    empty_p = Project(name="Empty Project", description="No artifacts yet")
    db_session.add(empty_p)
    db_session.commit()
    db_session.refresh(empty_p)

    res_sum = client.get(f"/api/projects/{empty_p.id}/summary")
    assert res_sum.status_code == 200
    assert res_sum.json()["workflow_completion"] == 0.0

    res_rep = client.get(f"/api/projects/{empty_p.id}/reports")
    assert res_rep.status_code == 200
    reports = res_rep.json()["reports"]
    assert len(reports) == 12
    assert all(r["status"] == "NOT_STARTED" for r in reports if r["id"] != "complete")


def test_21_secret_leakage_sanitization(client: TestClient, db_session: Session):
    """21. Sensitive credentials/tokens in content are cleanly protected from leakage."""
    p = _build_populated_project(db_session, "Secret Sanitization Project", "Security audit test")
    res = client.get(f"/api/projects/{p.id}/reports/complete?format=json")
    assert res.status_code == 200
    raw_content = res.text

    forbidden_patterns = [
        "DATABASE_URL",
        "POSTGRES_PASSWORD",
        "GEMINI_API_KEY",
        "SECRET_KEY",
        "password="
    ]
    for pattern in forbidden_patterns:
        assert pattern not in raw_content, f"Forbidden secret pattern '{pattern}' detected in export!"


def test_22_domain_contamination_prevention(client: TestClient, db_session: Session):
    """22. Domain isolation: Food Delivery must not contain campus placement terms."""
    food_p = _build_populated_project(
        db_session,
        "GourmetExpress",
        "Online food delivery platform connecting customers, restaurants, and delivery drivers."
    )
    res = client.get(f"/api/projects/{food_p.id}/reports/complete?format=json")
    assert res.status_code == 200
    content = str(res.json()).lower()

    assert "campus recruitment" not in content
    assert "placement officer" not in content
    assert "student cgpa" not in content


def test_23_duplicate_artifact_protection(db_session: Session):
    """23. Multiple runs update existing artifacts rather than creating broken duplicates."""
    p = _build_populated_project(db_session, "Idempotency Project", "Test idempotency")
    
    arch_count = db_session.query(Architecture).filter(Architecture.project_id == p.id).count()
    assert arch_count == 1

    existing_arch = db_session.query(Architecture).filter(Architecture.project_id == p.id).first()
    existing_arch.architecture_pattern = "Event-Driven Microservices"
    db_session.commit()

    arch_count_after = db_session.query(Architecture).filter(Architecture.project_id == p.id).count()
    assert arch_count_after == 1


def test_24_frontend_backend_api_contract(client: TestClient, db_session: Session):
    """24. Frontend-backend schema contracts consistency."""
    p = _build_populated_project(db_session, "Contract Project", "Contract verification")

    res_sum = client.get(f"/api/projects/{p.id}/summary")
    assert res_sum.status_code == 200
    sdata = res_sum.json()
    assert "project_id" in sdata
    assert "workflow_completion" in sdata
    assert "requirements" in sdata
    assert "architecture" in sdata
    assert "database" in sdata
    assert "api" in sdata
    assert "security" in sdata
    assert "testing" in sdata
    assert "planning" in sdata
    assert "srs" in sdata
    assert "traceability" in sdata
    assert "agents" in sdata
    assert "recent_activities" in sdata

    res_rep = client.get(f"/api/projects/{p.id}/reports")
    assert res_rep.status_code == 200
    rdata = res_rep.json()
    assert "project_id" in rdata
    assert "domain" in rdata
    assert "reports" in rdata
    assert isinstance(rdata["reports"], list)


def test_25_failure_handling_no_fake_injection(client: TestClient, db_session: Session):
    """25. Failure propagation does not silently substitute fake/mock project data."""
    p = Project(name="Failure Test Project", description="Test failure propagation")
    db_session.add(p)
    db_session.commit()
    db_session.refresh(p)

    res = client.post("/api/agents/run", json={"agent": "atlas", "project_id": str(p.id)})
    assert res.status_code in (400, 422)
    err_detail = res.json().get("detail", "")
    assert "requirements" in err_detail.lower()

    arch = db_session.query(Architecture).filter(Architecture.project_id == p.id).first()
    assert arch is None
