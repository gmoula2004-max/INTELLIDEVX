"""
Phase 6 Automated Tests:
- Continuous / incremental traceability refresh
- Explainable defect remediation suggestions
- Advisory defect remediation REST API
- Bidirectional traceability graph queries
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
from app.models.traceability import RequirementTraceLink, CrossArtifactValidationRecord
from app.services.traceability_service import traceability_service
from app.services.validation_engine import validation_engine
from app.services.remediation_service import remediation_service
from app.orchestration.nodes import _safe_refresh_traceability


client = TestClient(app)


def test_continuous_traceability_refresh_hook(db_session: Session):
    """
    Verifies that _safe_refresh_traceability executes safely and updates
    PostgreSQL traceability links and cross-artifact validation records.
    """
    project = Project(
        name="Continuous Refresh Test Project",
        description="Testing automated continuous traceability synchronization.",
        status="in_progress"
    )
    db_session.add(project)
    db_session.commit()
    db_session.refresh(project)

    # Add a requirement
    req = Requirement(
        project_id=project.id,
        text="Customers can place food orders online.",
        type="functional",
        priority="high"
    )
    db_session.add(req)
    db_session.commit()

    # Trigger safe continuous refresh
    _safe_refresh_traceability(db_session, project.id, "ada")

    # Verify that validation records and trace links were generated in DB
    links = db_session.query(RequirementTraceLink).filter_by(project_id=project.id).all()
    # At this point, only requirement exists, so requirement is detected as orphan
    val_records = db_session.query(CrossArtifactValidationRecord).filter_by(project_id=project.id).all()
    assert len(val_records) > 0

    # Now simulate Nova completing and persisting database schema
    schema = DatabaseSchema(
        project_id=project.id,
        database_type="PostgreSQL",
        schema_summary="Relational tables for food orders and customers",
        tables=[
            {
                "table_name": "orders",
                "description": "Customer food orders and status tracking",
                "columns": [{"name": "id", "type": "UUID", "is_primary_key": True}]
            }
        ],
        relationships=[]
    )
    db_session.add(schema)
    db_session.commit()

    # Trigger continuous refresh for Nova
    _safe_refresh_traceability(db_session, project.id, "nova")

    # Verify trace links now link requirement to 'orders' table
    links = db_session.query(RequirementTraceLink).filter_by(
        project_id=project.id,
        target_artifact_type="database_table"
    ).all()
    assert len(links) >= 1
    assert links[0].target_artifact_id == "orders"
    assert links[0].validation_status in ("VALID", "WARNING")


def test_explainable_defect_remediation_generation(db_session: Session):
    """
    Verifies that remediation_service generates structured advisory suggestions
    with root causes, suggested actions, and target agent mappings.
    """
    project = Project(
        name="Defect Remediation Test",
        description="Testing advisory defect remediation generation.",
        status="in_progress"
    )
    db_session.add(project)
    db_session.commit()
    db_session.refresh(project)

    # Add requirement without any API, test case, or security control
    req = Requirement(
        project_id=project.id,
        text="Shoppers can pay securely using credit cards and digital wallets.",
        type="functional",
        priority="high"
    )
    db_session.add(req)
    db_session.commit()

    # Synthesize remediations
    remediations_resp = remediation_service.get_remediations(db_session, project.id)

    assert remediations_resp.total_defects > 0
    assert len(remediations_resp.remediations) == remediations_resp.total_defects

    rule_ids = {r.rule_id for r in remediations_resp.remediations}
    target_agents = {r.target_agent for r in remediations_resp.remediations}

    # Should detect missing test case and target QA
    assert "VAL-REQ-TEST-001" in rule_ids
    assert "qa" in target_agents

    # Should detect unmitigated security risk for payment and target Sentinel
    assert "VAL-REQ-SEC-001" in rule_ids
    assert "sentinel" in target_agents

    # Check that root causes and actions are explainable
    for rem in remediations_resp.remediations:
        assert rem.id.startswith("REM-")
        assert len(rem.root_cause_explanation) > 20
        assert len(rem.suggested_action) > 10
        assert rem.target_agent in ("qa", "flux", "sentinel", "nova", "ada", "atlas")
        assert rem.severity in ("HIGH", "MEDIUM", "LOW")


def test_remediations_are_advisory_only(db_session: Session):
    """
    Confirms that generating remediations does NOT mutate or delete artifacts.
    """
    project = Project(
        name="Advisory Invariance Test",
        description="Verify advisory nature of remediations.",
        status="in_progress"
    )
    db_session.add(project)
    db_session.commit()
    db_session.refresh(project)

    req = Requirement(
        project_id=project.id,
        text="Patients can schedule doctor consultations.",
        type="functional",
        priority="high"
    )
    db_session.add(req)
    db_session.commit()

    # Fetch initial requirement count
    initial_req_count = db_session.query(Requirement).filter_by(project_id=project.id).count()

    # Generate remediations multiple times
    rem_1 = remediation_service.get_remediations(db_session, project.id)
    rem_2 = remediation_service.get_remediations(db_session, project.id)

    # Verify idempotency and non-destructive invariant
    post_req_count = db_session.query(Requirement).filter_by(project_id=project.id).count()
    assert initial_req_count == post_req_count
    assert rem_1.total_defects == rem_2.total_defects


def test_api_remediations_endpoint(db_session: Session):
    """
    Tests the GET /api/projects/{project_id}/remediations REST endpoint.
    """
    project = Project(
        name="REST Remediation Test",
        description="Testing REST endpoint for advisory remediations.",
        status="in_progress"
    )
    db_session.add(project)
    db_session.commit()
    db_session.refresh(project)

    req = Requirement(
        project_id=project.id,
        text="Customers can cancel pending food orders before restaurant acceptance.",
        type="functional",
        priority="medium"
    )
    db_session.add(req)
    db_session.commit()

    response = client.get(f"/api/projects/{project.id}/remediations")
    assert response.status_code == 200

    data = response.json()
    assert data["project_id"] == str(project.id)
    assert "total_defects" in data
    assert "remediations" in data
    assert len(data["remediations"]) == data["total_defects"]


def test_bidirectional_graph_query_endpoint(db_session: Session):
    """
    Tests the GET /api/projects/{project_id}/traceability/bidirectional endpoint
    for feeding the visual dependency graph in both forward and reverse directions.
    """
    project = Project(
        name="Graph Query Test",
        description="Testing bidirectional trace link retrieval for visual graph.",
        status="in_progress"
    )
    db_session.add(project)
    db_session.commit()
    db_session.refresh(project)

    req = Requirement(
        project_id=project.id,
        text="Drivers can view order delivery addresses and customer contact info.",
        type="functional",
        priority="high"
    )
    db_session.add(req)
    db_session.commit()

    # Create an API endpoint
    api_spec = ApiSpecification(
        project_id=project.id,
        api_summary="Delivery Driver Endpoints",
        endpoints=[
            {
                "method": "GET",
                "path": "/api/delivery/orders/{order_id}/address",
                "summary": "Retrieve delivery address and customer contact for order"
            }
        ]
    )
    db_session.add(api_spec)
    db_session.commit()

    # Build traceability links
    traceability_service.build_traceability(db_session, project.id)

    # 1. Forward query: Requirement -> Artifacts
    fwd_resp = client.get(
        f"/api/projects/{project.id}/traceability/bidirectional",
        params={"artifact_type": "requirement", "artifact_id": str(req.id)}
    )
    assert fwd_resp.status_code == 200
    fwd_data = fwd_resp.json()
    assert fwd_data["artifact_id"] == str(req.id)
    assert len(fwd_data["forward_links"]) >= 1

    # 2. Reverse query: API Endpoint -> Requirements
    rev_resp = client.get(
        f"/api/projects/{project.id}/traceability/bidirectional",
        params={"artifact_type": "api_endpoint", "artifact_id": "GET /api/delivery/orders/{order_id}/address"}
    )
    assert rev_resp.status_code == 200
    rev_data = rev_resp.json()
    assert len(rev_data["reverse_links"]) >= 1
    assert rev_data["reverse_links"][0]["source_artifact_id"] == str(req.id)
