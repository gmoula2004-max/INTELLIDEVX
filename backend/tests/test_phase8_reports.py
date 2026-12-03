"""
Test Suite for Phase 8: Professional Artifact Export & Complete SDLC Reporting.
Verifies all 12 reports, PDF binary generation, JSON preview, Markdown generation,
project isolation, export immutability, zero secret leakage, and cross-domain independence.
"""

import uuid
import pytest
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.main import app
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
from app.models.agent_activity import AgentActivity

client = TestClient(app)


@pytest.fixture
def populated_project(db_session: Session) -> Project:
    """Fixture creating a fully populated project with all 9 SDLC artifacts."""
    proj = Project(
        name="Phase 8 Enterprise Telehealth Portal",
        description="Comprehensive healthcare consultation and medical record management system.",
        status="active"
    )
    db_session.add(proj)
    db_session.commit()
    db_session.refresh(proj)
    pid = proj.id

    # 1. Requirements
    r1 = Requirement(project_id=pid, text="Patients can schedule telehealth video calls with specialists.", type="functional", priority="high")
    r2 = Requirement(project_id=pid, text="Video stream encryption must use TLS 1.3.", type="non_functional", priority="critical")
    r3 = Requirement(project_id=pid, text="As a doctor, I want to review past consultation notes.", type="user_story", priority="medium")
    db_session.add_all([r1, r2, r3])
    db_session.commit()
    db_session.refresh(r1)

    # Quality Analysis for r1
    qa = QualityAnalysis(
        requirement_id=r1.id,
        overall_score=92.5,
        completeness_score=90.0,
        clarity_score=94.0,
        ambiguity_score=93.0,
        issues=[{"id": "ISSUE-01", "rule_id": "ISO-25010", "description": "Define specific reconnection timeouts.", "severity": "low"}],
        suggested_rewrite="Patients can schedule encrypted telehealth video consultations with verified specialists."
    )
    db_session.add(qa)

    # 2. Architecture
    arch = Architecture(
        project_id=pid,
        architecture_style="Event-Driven Microservices",
        architecture_pattern="API Gateway & Event Broker",
        architecture_summary="Scalable telehealth consultation topology.",
        components=[
            {"id": "c-consult", "name": "Consultation Service", "responsibility": "Manage video sessions", "technology": "FastAPI"},
            {"id": "c-emr", "name": "EMR Service", "responsibility": "Medical records persistence", "technology": "Go"}
        ]
    )
    db_session.add(arch)

    # 3. Database Schema
    dbs = DatabaseSchema(
        project_id=pid,
        database_type="PostgreSQL",
        schema_summary="HIPAA compliant relational storage schema.",
        tables=[
            {
                "name": "consultations",
                "columns": [
                    {"name": "id", "type": "UUID", "primary_key": True, "nullable": False},
                    {"name": "patient_id", "type": "UUID", "primary_key": False, "nullable": False},
                    {"name": "scheduled_at", "type": "TIMESTAMP", "primary_key": False, "nullable": False}
                ]
            }
        ],
        relationships=[{"source": "consultations", "target": "patients"}]
    )
    db_session.add(dbs)

    # 4. API Specification
    api = ApiSpecification(
        project_id=pid,
        api_style="REST",
        base_path="/api/v1",
        version="v1",
        api_summary="Telehealth patient consultation endpoints.",
        endpoints=[
            {
                "method": "POST",
                "path": "/consultations/schedule",
                "summary": "Schedule consultation",
                "auth_required": True
            }
        ]
    )
    db_session.add(api)

    # 5. Security Audit
    sec = SecurityAudit(
        project_id=pid,
        security_score=88.0,
        risk_level="low",
        security_summary="HIPAA and OWASP Top 10 security audit.",
        threat_model=[
            {
                "threat_id": "T-01",
                "category": "Information Disclosure",
                "description": "Eavesdropping on consultation audio",
                "severity": "high",
                "mitigation": "End-to-end SRTP encryption"
            }
        ],
        recommendations=[{"id": "REC-01", "name": "Enforce mTLS on all inter-service traffic"}]
    )
    db_session.add(sec)

    # 6. Test Cases
    tc = TestCase(
        project_id=pid,
        test_case_id="TC-MED-001",
        title="Schedule Valid Consultation",
        scenario="Patient requests appointment with available physician",
        expected_result="201 Created with confirmation token",
        priority="high",
        test_type="functional"
    )
    db_session.add(tc)

    # 7. Project Plan
    plan = ProjectPlan(
        project_id=pid,
        methodology="Agile Scrum",
        project_duration="12 weeks",
        team_size=6,
        roadmap_summary="Clinical consultation MVP release roadmap.",
        project_summary="Agile delivery plan",
        sprints=[
            {"id": "S1", "name": "Sprint 1 — Video Pipeline", "goal": "Deploy WebRTC signaling", "duration": "2 weeks"}
        ],
        work_breakdown_structure=[
            {"task_id": "TSK-01", "title": "Configure Coturn server", "priority": "high", "assigned_role": "DevOps"}
        ]
    )
    db_session.add(plan)

    # 8. SRS Document
    srs = SrsDocument(
        project_id=pid,
        document_title="Telehealth Software Requirements Specification",
        document_version="1.0.0",
        document_status="approved",
        executive_summary="Executive summary of clinical telehealth architecture.",
        sections=[
            {"id": "SEC-01", "title": "1. Introduction", "content": "This document specifies the Telehealth platform requirements."}
        ],
        document_markdown="# Telehealth SRS\n\nFull specifications."
    )
    db_session.add(srs)

    db_session.commit()
    return proj


# =============================================================================
# 1. Report Listing Tests
# =============================================================================
def test_list_reports(populated_project: Project):
    pid = populated_project.id
    resp = client.get(f"/api/projects/{pid}/reports")
    assert resp.status_code == 200
    data = resp.json()

    assert data["project_name"] == populated_project.name
    assert len(data["reports"]) == 12
    report_ids = [r["id"] for r in data["reports"]]
    assert "requirements" in report_ids
    assert "architecture" in report_ids
    assert "database" in report_ids
    assert "api" in report_ids
    assert "security" in report_ids
    assert "testing" in report_ids
    assert "planning" in report_ids
    assert "srs" in report_ids
    assert "traceability" in report_ids
    assert "validation" in report_ids
    assert "complete" in report_ids


# =============================================================================
# 2. Individual Report Tests (JSON & PDF)
# =============================================================================
@pytest.mark.parametrize("report_endpoint", [
    "requirements",
    "quality",
    "architecture",
    "database",
    "api",
    "security",
    "testing",
    "planning",
    "srs",
    "traceability",
    "validation",
    "complete"
])
def test_all_reports_json_and_pdf(populated_project: Project, report_endpoint: str):
    pid = populated_project.id

    # 1. Test JSON format (for in-browser preview)
    json_resp = client.get(f"/api/projects/{pid}/reports/{report_endpoint}?format=json")
    assert json_resp.status_code == 200
    json_data = json_resp.json()
    assert "metadata" in json_data
    assert json_data["metadata"]["project_name"] == populated_project.name

    # 2. Test PDF format (for publication download)
    pdf_resp = client.get(f"/api/projects/{pid}/reports/{report_endpoint}?format=pdf")
    assert pdf_resp.status_code == 200
    assert pdf_resp.headers["content-type"] == "application/pdf"
    assert "attachment; filename=" in pdf_resp.headers["content-disposition"]
    assert pdf_resp.content.startswith(b"%PDF-")  # Valid PDF binary signature
    assert len(pdf_resp.content) > 500  # Non-trivial PDF size


# =============================================================================
# 3. Markdown Format Generation Test
# =============================================================================
def test_markdown_report_generation(populated_project: Project):
    pid = populated_project.id
    resp = client.get(f"/api/projects/{pid}/reports/requirements?format=markdown")
    assert resp.status_code == 200
    assert "text/markdown" in resp.headers["content-type"]
    assert "# Requirements Report" in resp.text
    assert populated_project.name in resp.text
    assert "FR-001" in resp.text


# =============================================================================
# 4. Project Isolation Test
# =============================================================================
def test_project_isolation_reports(db_session: Session, populated_project: Project):
    """Verifies that Project B export never contains Project A data."""
    # Create distinct Project B
    proj_b = Project(
        name="Project B Isolated E-Commerce",
        description="Online grocery delivery marketplace.",
        status="active"
    )
    db_session.add(proj_b)
    db_session.commit()
    db_session.refresh(proj_b)

    # Add Project B requirement
    rb = Requirement(project_id=proj_b.id, text="Customers can purchase organic avocados.", type="functional")
    db_session.add(rb)
    db_session.commit()

    # Query Project B report
    resp_b = client.get(f"/api/projects/{proj_b.id}/reports/requirements?format=json")
    assert resp_b.status_code == 200
    data_b = resp_b.json()

    assert data_b["metadata"]["project_name"] == "Project B Isolated E-Commerce"
    # Project B must contain its own requirement
    assert any("avocados" in r["text"] for r in data_b["functional_requirements"])
    # Project B must NEVER contain Project A telehealth requirement
    assert not any("telehealth" in r["text"] for r in data_b["functional_requirements"])


# =============================================================================
# 5. Empty Project Handling Test
# =============================================================================
def test_empty_project_reports(db_session: Session):
    """Verifies that empty projects return NOT_STARTED without crashing or fabricating data."""
    empty_proj = Project(
        name="Empty Brand New Project",
        description="No artifacts created yet.",
        status="draft"
    )
    db_session.add(empty_proj)
    db_session.commit()
    db_session.refresh(empty_proj)

    # Query JSON
    resp = client.get(f"/api/projects/{empty_proj.id}/reports/requirements?format=json")
    assert resp.status_code == 200
    data = resp.json()
    assert data["metadata"]["status"] == "NOT_STARTED"
    assert data["total_requirements"] == 0
    assert len(data["functional_requirements"]) == 0

    # Query PDF (should produce clean NOT_STARTED document rather than crashing)
    pdf_resp = client.get(f"/api/projects/{empty_proj.id}/reports/requirements?format=pdf")
    assert pdf_resp.status_code == 200
    assert pdf_resp.content.startswith(b"%PDF-")


# =============================================================================
# 6. Export Immutability Test
# =============================================================================
def test_export_immutability(db_session: Session, populated_project: Project):
    """Verifies that exporting reports does NOT alter, insert, or delete any database rows."""
    pid = populated_project.id

    # Record row counts prior to export
    initial_req_count = db_session.query(Requirement).filter(Requirement.project_id == pid).count()
    initial_arch_count = db_session.query(Architecture).filter(Architecture.project_id == pid).count()
    initial_db_count = db_session.query(DatabaseSchema).filter(DatabaseSchema.project_id == pid).count()
    initial_api_count = db_session.query(ApiSpecification).filter(ApiSpecification.project_id == pid).count()
    initial_tc_count = db_session.query(TestCase).filter(TestCase.project_id == pid).count()
    initial_srs_count = db_session.query(SrsDocument).filter(SrsDocument.project_id == pid).count()

    # Trigger multiple PDF and JSON export calls
    client.get(f"/api/projects/{pid}/reports/complete?format=pdf")
    client.get(f"/api/projects/{pid}/reports/requirements?format=pdf")
    client.get(f"/api/projects/{pid}/reports/database?format=json")
    client.get(f"/api/projects/{pid}/reports/traceability?format=pdf")

    # Re-verify row counts
    assert db_session.query(Requirement).filter(Requirement.project_id == pid).count() == initial_req_count
    assert db_session.query(Architecture).filter(Architecture.project_id == pid).count() == initial_arch_count
    assert db_session.query(DatabaseSchema).filter(DatabaseSchema.project_id == pid).count() == initial_db_count
    assert db_session.query(ApiSpecification).filter(ApiSpecification.project_id == pid).count() == initial_api_count
    assert db_session.query(TestCase).filter(TestCase.project_id == pid).count() == initial_tc_count
    assert db_session.query(SrsDocument).filter(SrsDocument.project_id == pid).count() == initial_srs_count


# =============================================================================
# 7. No Secret Leakage Test
# =============================================================================
def test_no_secret_leakage_in_reports(populated_project: Project):
    """Verifies that reports never expose API keys, database credentials, or environment secrets."""
    pid = populated_project.id
    resp = client.get(f"/api/projects/{pid}/reports/complete?format=json")
    assert resp.status_code == 200
    raw_content = resp.text

    forbidden_patterns = [
        "DATABASE_URL",
        "POSTGRES_PASSWORD",
        "GEMINI_API_KEY",
        "SECRET_KEY",
        "Bearer eyJ",
        "password="
    ]
    for pattern in forbidden_patterns:
        assert pattern not in raw_content, f"Forbidden secret pattern '{pattern}' detected in export!"


# =============================================================================
# 8. Cross-Domain Independence Test
# =============================================================================
@pytest.mark.parametrize("domain_name,statement", [
    ("College Placement", "Students apply for campus recruitment drives and interview with visiting corporate recruiters."),
    ("Food Delivery", "Customers order meals from local restaurants and track courier delivery in real time."),
    ("Hospital Healthcare", "Patients book clinical consultations and review laboratory diagnostic reports."),
    ("E-Commerce", "Shoppers browse electronics catalogs, manage shopping carts, and process credit card checkout.")
])
def test_cross_domain_reports(db_session: Session, domain_name: str, statement: str):
    """Verifies that report metadata reflects dynamic domain classification across 4 benchmarks."""
    proj = Project(name=f"{domain_name} System", description=statement, status="active")
    db_session.add(proj)
    db_session.commit()
    db_session.refresh(proj)

    resp = client.get(f"/api/projects/{proj.id}/reports/requirements?format=json")
    assert resp.status_code == 200
    data = resp.json()

    # The domain must not be UNKNOWN or defaulted to College Placement for Food/Hospital/E-Commerce
    domain = data["metadata"]["domain"]
    assert domain != "UNKNOWN"
    if domain_name == "Food Delivery":
        assert "Food" in domain or "Delivery" in domain
    elif domain_name == "Hospital Healthcare":
        assert "Health" in domain or "Medical" in domain
    elif domain_name == "E-Commerce":
        assert "Commerce" in domain or "Retail" in domain


# =============================================================================
# 9. Invalid Project ID Test
# =============================================================================
def test_invalid_project_id_404():
    random_id = uuid.uuid4()
    resp = client.get(f"/api/projects/{random_id}/reports/requirements")
    assert resp.status_code == 404
    assert f"Project with ID '{random_id}' not found" in resp.json()["detail"]
