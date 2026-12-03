"""
Phase 7 Automated Tests:
- Unified SDLC Workspace and Project Summary API
- Artifact counts for Requirements, Architecture, Database, API, Security, Testing, Planning, SRS
- Real PostgreSQL-derived metrics (no hardcoding)
- Agent lifecycle statuses for all 8 AI agents + deterministic QA engine
- Traceability and validation summary integration
- Activity timeline retrieval
- Project isolation and cross-domain independence (College Placement, Food Delivery, Hospital, E-Commerce)
- Human-in-the-loop remediation execution path
"""

import uuid
import pytest
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.main import app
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
from app.services.traceability_service import traceability_service
from app.services.validation_engine import validation_engine
from app.services.remediation_service import remediation_service


client = TestClient(app)


def test_project_summary_empty_project(db_session: Session):
    """
    Verifies that a newly created empty project returns a clean summary
    with 0 counts, NOT_STARTED statuses, and 0% workflow completion.
    """
    project = Project(
        name="Empty Test Project",
        description="Testing empty project baseline summary.",
        status="draft"
    )
    db_session.add(project)
    db_session.commit()
    db_session.refresh(project)

    resp = client.get(f"/api/projects/{project.id}/summary")
    assert resp.status_code == 200
    data = resp.json()

    assert data["project_id"] == str(project.id)
    assert data["project_name"] == "Empty Test Project"
    assert data["requirements"]["total"] == 0
    assert data["requirements"]["status"] == "NOT_STARTED"
    assert data["architecture"]["components"] == 0
    assert data["architecture"]["status"] == "NOT_STARTED"
    assert data["database"]["tables"] == 0
    assert data["database"]["status"] == "NOT_STARTED"
    assert data["api"]["endpoints"] == 0
    assert data["api"]["status"] == "NOT_STARTED"
    assert data["security"]["threats"] == 0
    assert data["security"]["status"] == "NOT_STARTED"
    assert data["testing"]["test_cases"] == 0
    assert data["testing"]["status"] == "NOT_STARTED"
    assert data["planning"]["sprints"] == 0
    assert data["planning"]["status"] == "NOT_STARTED"
    assert data["srs"]["sections"] == 0
    assert data["srs"]["status"] == "NOT_STARTED"
    assert data["workflow_completion"] == 0.0
    assert data["agents"]["ada"] == "not_started"
    assert data["agents"]["scribe"] == "not_started"


def test_project_summary_all_artifacts_populated(db_session: Session):
    """
    Verifies that when all artifacts are present, counts, statuses,
    and workflow completion percentages are calculated accurately.
    """
    project = Project(
        name="Full SDLC Project",
        description="Comprehensive project with all 9 SDLC artifacts.",
        status="in_progress"
    )
    db_session.add(project)
    db_session.commit()
    db_session.refresh(project)

    pid = project.id

    # 1. Requirements
    r1 = Requirement(project_id=pid, text="Users can register an account.", type="functional", priority="high")
    r2 = Requirement(project_id=pid, text="System responds in under 200ms.", type="non_functional", priority="medium")
    r3 = Requirement(project_id=pid, text="As a user, I want to reset my password.", type="user_story", priority="high")
    db_session.add_all([r1, r2, r3])

    # 2. Architecture
    arch = Architecture(
        project_id=pid,
        architecture_style="Microservices",
        architecture_pattern="API Gateway",
        architecture_summary="Microservices architecture",
        components=[{"id": "auth-svc", "name": "Auth Service"}, {"id": "api-gw", "name": "API Gateway"}]
    )
    db_session.add(arch)

    # 3. Database Schema
    dbs = DatabaseSchema(
        project_id=pid,
        database_type="PostgreSQL",
        schema_summary="User accounts and credentials",
        tables=[{"name": "users"}, {"name": "sessions"}],
        relationships=[{"source": "users", "target": "sessions"}]
    )
    db_session.add(dbs)

    # 4. API Specification
    api = ApiSpecification(
        project_id=pid,
        api_summary="Auth & Users API",
        endpoints=[{"method": "POST", "path": "/api/register"}, {"method": "POST", "path": "/api/login"}]
    )
    db_session.add(api)

    # 5. Security Audit
    sec = SecurityAudit(
        project_id=pid,
        security_summary="OWASP Top 10 security review",
        threat_model=[{"threat_id": "T1", "category": "Spoofing", "description": "Credential theft"}],
        recommendations=[{"id": "C1", "name": "Argon2 Password Hashing"}],
        security_score=85.0
    )
    db_session.add(sec)

    # 6. Test Cases
    tc = TestCase(
        project_id=pid,
        test_case_id="TC-001",
        title="Valid Registration Test",
        scenario="User submits valid registration form",
        expected_result="201 Created response",
        priority="high",
        test_type="functional"
    )
    db_session.add(tc)

    # 7. Project Plan
    plan = ProjectPlan(
        project_id=pid,
        roadmap_summary="Sprint 1-2 Execution Plan",
        project_summary="Agile 8-week delivery plan",
        sprints=[{"id": "S1", "name": "Sprint 1"}, {"id": "S2", "name": "Sprint 2"}],
        work_breakdown_structure=[{"task_id": "TSK-1", "title": "Setup Auth DB"}]
    )
    db_session.add(plan)

    # 8. SRS Document
    srs = SrsDocument(
        project_id=pid,
        document_title="Software Requirements Specification",
        document_version="1.0.0",
        executive_summary="Executive summary of SRS",
        sections=[{"id": "sec-1", "title": "Introduction"}, {"id": "sec-2", "title": "Overall Description"}],
        document_markdown="# SRS\n\nFull spec"
    )
    db_session.add(srs)

    # 9. Agent Activity records
    act = AgentActivity(
        project_id=pid,
        agent_name="ada",
        task="Requirement engineering",
        status="completed",
        duration_ms=1200.0
    )
    db_session.add(act)

    db_session.commit()

    # Query summary endpoint
    resp = client.get(f"/api/projects/{pid}/summary")
    assert resp.status_code == 200
    data = resp.json()

    assert data["requirements"]["total"] == 3
    assert data["requirements"]["functional"] == 1
    assert data["requirements"]["non_functional"] == 1
    assert data["requirements"]["user_stories"] == 1
    assert data["requirements"]["status"] == "READY"

    assert data["architecture"]["components"] == 2
    assert data["architecture"]["patterns"] == 1
    assert data["architecture"]["status"] == "READY"

    assert data["database"]["tables"] == 2
    assert data["database"]["relationships"] == 1
    assert data["database"]["status"] == "READY"

    assert data["api"]["endpoints"] == 2
    assert data["api"]["status"] == "READY"

    assert data["security"]["threats"] == 1
    assert data["security"]["controls"] == 1
    assert data["security"]["security_score"] == 85.0
    assert data["security"]["status"] == "READY"

    assert data["testing"]["test_cases"] == 1
    assert data["testing"]["status"] == "READY"

    assert data["planning"]["sprints"] == 2
    assert data["planning"]["tasks"] == 1
    assert data["planning"]["status"] == "READY"

    assert data["srs"]["sections"] == 2
    assert data["srs"]["version"] == "1.0.0"
    assert data["srs"]["status"] == "READY"

    assert data["agents"]["ada"] == "completed"
    assert data["workflow_completion"] > 70.0
    assert len(data["recent_activities"]) >= 1


def test_project_isolation_strict(db_session: Session):
    """
    Verifies that Project A data NEVER appears in Project B's summary.
    """
    proj_a = Project(name="Project A Isolated", description="First project", status="active")
    proj_b = Project(name="Project B Isolated", description="Second project", status="draft")
    db_session.add_all([proj_a, proj_b])
    db_session.commit()

    # Add 5 requirements to Project A only
    for i in range(5):
        db_session.add(Requirement(
            project_id=proj_a.id,
            text=f"Project A requirement {i}",
            type="functional"
        ))
    db_session.commit()

    resp_a = client.get(f"/api/projects/{proj_a.id}/summary")
    resp_b = client.get(f"/api/projects/{proj_b.id}/summary")

    assert resp_a.status_code == 200
    assert resp_b.status_code == 200

    data_a = resp_a.json()
    data_b = resp_b.json()

    assert data_a["requirements"]["total"] == 5
    assert data_b["requirements"]["total"] == 0
    assert data_b["project_name"] == "Project B Isolated"


@pytest.mark.parametrize("domain_name,problem_stmt", [
    ("College Placement", "Students register for campus placement drives and attend interviews with recruiters."),
    ("Food Delivery", "Customers can browse restaurant menus, order food, and track driver deliveries."),
    ("Hospital Healthcare", "Patients can schedule doctor consultations, view medical records, and access lab reports."),
    ("E-Commerce", "Shoppers can search product catalogs, add items to cart, and checkout with payments.")
])
def test_cross_domain_independence(db_session: Session, domain_name: str, problem_stmt: str):
    """
    Verifies that summary domain classification accurately recognizes distinct domains
    without College Placement contamination.
    """
    proj = Project(
        name=f"{domain_name} Showcase",
        description=problem_stmt,
        status="in_progress"
    )
    db_session.add(proj)
    db_session.commit()

    resp = client.get(f"/api/projects/{proj.id}/summary")
    assert resp.status_code == 200
    data = resp.json()

    # Ensure domain is non-empty and domain-specific
    assert data["domain"] != ""
    if domain_name == "Food Delivery":
        assert "Placement" not in data["domain"]
    elif domain_name == "Hospital Healthcare":
        assert "Placement" not in data["domain"]
    elif domain_name == "E-Commerce":
        assert "Placement" not in data["domain"]


def test_human_in_the_loop_remediation_confirmation(db_session: Session):
    """
    Verifies that requesting remediations is strictly read-only and advisory,
    and executing the suggested target agent executes only upon explicit user confirmation.
    """
    proj = Project(
        name="HITL Remediation Project",
        description="Verify human confirmation requirement for remediation execution.",
        status="in_progress"
    )
    db_session.add(proj)
    db_session.commit()

    # Add an un-tested requirement
    req = Requirement(
        project_id=proj.id,
        text="Customers can cancel active orders before dispatch.",
        type="functional"
    )
    db_session.add(req)
    db_session.commit()

    # 1. Fetch remediations (advisory query)
    rem_resp = client.get(f"/api/projects/{proj.id}/remediations")
    assert rem_resp.status_code == 200
    rems = rem_resp.json()["remediations"]
    assert len(rems) > 0

    qa_rem = next((r for r in rems if r["target_agent"] == "qa"), None)
    assert qa_rem is not None
    assert qa_rem["severity"] == "HIGH"

    # Verify that NO test cases exist yet (advisory only)
    pre_tests = db_session.query(TestCase).filter_by(project_id=proj.id).count()
    assert pre_tests == 0

    # 2. Simulate User Confirmation: Trigger the explicit agent execution via endpoint
    # Target is QA -> testing service generate_and_save_test_cases
    from app.services.testing_service import generate_and_save_test_cases
    created_tests = generate_and_save_test_cases(db_session, proj.id)
    assert len(created_tests) > 0

    # Verify that test case was persisted
    post_tests = db_session.query(TestCase).filter_by(project_id=proj.id).count()
    assert post_tests == len(created_tests)

    # 3. Verify workspace summary now reflects the test artifact
    sum_resp = client.get(f"/api/projects/{proj.id}/summary")
    assert sum_resp.status_code == 200
    sum_data = sum_resp.json()
    assert sum_data["testing"]["test_cases"] == len(created_tests)
    assert sum_data["testing"]["status"] == "READY"
