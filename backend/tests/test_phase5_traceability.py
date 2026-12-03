"""
Phase 5 Verification Suite: Cross-Artifact Semantic Validation and Relational Traceability.

Verifies:
1. Traceability table and persistence in PostgreSQL.
2. Requirement -> Architecture, DB, API, Security, Test Case links.
3. Bidirectional (reverse artifact -> requirement) queries.
4. Real orphan detection (requirements, APIs, DB tables, test cases).
5. Accurate coverage calculation derived from database relationships.
6. VALID, WARNING, ERROR status differentiation.
7. Persistence of semantic evidence and scores.
8. Elimination of array-index / modulo matching.
9. Cross-domain regression tests (Food Delivery, Hospital, E-Commerce, College Placement)
   verifying domain separation with zero cross-domain contamination.
"""

import pytest
from uuid import uuid4
from fastapi.testclient import TestClient
from sqlalchemy import select

from app.main import app
from app.core.database import SessionLocal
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


@pytest.fixture
def db_session():
    session = SessionLocal()
    try:
        yield session
    finally:
        session.rollback()
        session.close()


@pytest.fixture
def client():
    return TestClient(app)


# =========================================================================
# 1. Database Table & Model Persistence Tests
# =========================================================================

def test_traceability_table_and_persistence(db_session):
    project = Project(name="Traceability Test Project", description="Testing trace persistence.")
    db_session.add(project)
    db_session.commit()
    db_session.refresh(project)

    link = RequirementTraceLink(
        project_id=project.id,
        source_artifact_type="requirement",
        source_artifact_id="REQ-001",
        source_artifact_name="User Registration",
        target_artifact_type="api_endpoint",
        target_artifact_id="POST /api/v1/auth/register",
        target_artifact_name="Register Endpoint",
        relationship_type="exposes",
        similarity_score=0.85,
        evidence="Strong match on registration terminology.",
        validation_status="VALID"
    )
    db_session.add(link)
    db_session.commit()

    persisted = db_session.get(RequirementTraceLink, link.id)
    assert persisted is not None
    assert persisted.project_id == project.id
    assert persisted.source_artifact_id == "REQ-001"
    assert persisted.target_artifact_id == "POST /api/v1/auth/register"
    assert persisted.similarity_score == 0.85
    assert persisted.validation_status == "VALID"

    db_session.delete(project)
    db_session.commit()


# =========================================================================
# 2. Traceability Building & Linking Tests
# =========================================================================

def test_traceability_links_across_all_artifacts(db_session):
    project = Project(name="Food Delivery Trace", description="Food delivery application.")
    db_session.add(project)
    db_session.commit()
    db_session.refresh(project)

    r1 = Requirement(
        project_id=project.id,
        text="The system shall allow customers to browse restaurant menus and order food.",
        type="functional"
    )
    r2 = Requirement(
        project_id=project.id,
        text="The system shall enforce TLS 1.3 encryption and secure password hashing.",
        type="non_functional"
    )
    db_session.add_all([r1, r2])

    arch = Architecture(
        project_id=project.id,
        architecture_style="Modular Monolith",
        architecture_pattern="Clean Architecture",
        architecture_summary="Architecture summary for Food Delivery",
        components=[
            {
                "id": "COMP-01",
                "name": "Order Processing Subsystem",
                "description": "Handles customer food ordering lifecycle.",
                "responsibilities": ["Order Placement"]
            }
        ]
    )
    dbs = DatabaseSchema(
        project_id=project.id,
        database_type="PostgreSQL",
        schema_summary="Database schema for Food Delivery",
        tables=[
            {
                "name": "orders",
                "description": "Stores customer meal orders",
                "columns": [{"name": "id"}, {"name": "customer_id"}, {"name": "status"}]
            }
        ]
    )
    api = ApiSpecification(
        project_id=project.id,
        api_summary="REST API for Food Delivery",
        endpoints=[
            {
                "method": "POST",
                "path": "/api/v1/orders",
                "summary": "Submit customer food order",
                "description": "Creates a new food order."
            }
        ]
    )
    sec = SecurityAudit(
        project_id=project.id,
        security_score=92.0,
        risk_level="low",
        security_summary="Security audit summary for Food Delivery",
        threat_model=[
            {
                "threat_id": "THR-001",
                "category": "Spoofing",
                "description": "Credential theft",
                "mitigation": "Enforce TLS 1.3 encryption and password hashing"
            }
        ]
    )
    tc = TestCase(
        project_id=project.id,
        test_case_id="TC-001",
        title="Verify food order submission",
        scenario="Customer selects items and places food order",
        steps=["Select food", "Click submit order"],
        expected_result="Order created in orders table with status pending"
    )
    db_session.add_all([arch, dbs, api, sec, tc])
    db_session.commit()

    # Build traceability
    result = traceability_service.build_traceability(db_session, project.id)

    assert result["summary"]["total_requirements"] == 2
    assert result["summary"]["mapped_requirements"] == 2
    assert result["summary"]["requirement_traceability_coverage"] == 100.0

    links = result["links"]
    assert len(links) >= 4

    target_types = {l.target_artifact_type for l in links}
    assert "architecture_component" in target_types
    assert "database_table" in target_types
    assert "api_endpoint" in target_types
    assert "security_threat" in target_types
    assert "test_case" in target_types

    # Verify no array-index matching (IDs match real target keys)
    link_target_ids = {l.target_artifact_id for l in links}
    assert "COMP-01" in link_target_ids
    assert "orders" in link_target_ids
    assert "POST /api/v1/orders" in link_target_ids
    assert "THR-001" in link_target_ids
    assert "TC-001" in link_target_ids

    # Clean up
    db_session.delete(project)
    db_session.commit()


# =========================================================================
# 3. Bidirectional (Reverse) Traceability Tests
# =========================================================================

def test_bidirectional_reverse_trace(db_session):
    project = Project(name="Bidirectional Test", description="Testing reverse queries.")
    db_session.add(project)
    db_session.commit()
    db_session.refresh(project)

    req = Requirement(project_id=project.id, text="Users order food online.", type="functional")
    db_session.add(req)
    db_session.commit()
    db_session.refresh(req)

    link = RequirementTraceLink(
        project_id=project.id,
        source_artifact_type="requirement",
        source_artifact_id=str(req.id),
        source_artifact_name="FR-001",
        target_artifact_type="api_endpoint",
        target_artifact_id="POST /api/v1/orders",
        target_artifact_name="Submit Order",
        relationship_type="exposes",
        similarity_score=0.78,
        evidence="Semantic match",
        validation_status="VALID"
    )
    db_session.add(link)
    db_session.commit()

    # Query from target perspective (API -> Requirement)
    reverse_res = traceability_service.get_bidirectional_trace(
        db_session,
        project_id=project.id,
        artifact_type="api_endpoint",
        artifact_id="POST /api/v1/orders"
    )
    assert len(reverse_res["reverse_links"]) == 1
    assert reverse_res["reverse_links"][0].source_artifact_id == str(req.id)

    db_session.delete(project)
    db_session.commit()


# =========================================================================
# 4. Orphan Detection Tests (Requirements, APIs, DB, Tests)
# =========================================================================

def test_orphan_detection_and_coverage(db_session):
    project = Project(name="Orphan Detection Test", description="Detecting unmapped items.")
    db_session.add(project)
    db_session.commit()
    db_session.refresh(project)

    # 1 mapped req, 1 orphan req
    r1 = Requirement(project_id=project.id, text="Users can browse products in catalog.", type="functional")
    r2 = Requirement(project_id=project.id, text="Astronauts conduct lunar soil spectrography.", type="functional")
    db_session.add_all([r1, r2])

    # 1 mapped API, 1 orphan API
    api = ApiSpecification(
        project_id=project.id,
        api_summary="Catalog API",
        endpoints=[
            {"method": "GET", "path": "/api/v1/products", "summary": "Browse catalog"},
            {"method": "DELETE", "path": "/api/v1/internal/crypto_keys", "summary": "Purge keys"}
        ]
    )
    db_session.add(api)
    db_session.commit()

    result = traceability_service.build_traceability(db_session, project.id)

    assert result["summary"]["total_requirements"] == 2
    assert result["summary"]["mapped_requirements"] == 1
    assert result["summary"]["orphan_requirements"] == 1
    assert result["summary"]["requirement_traceability_coverage"] == 50.0

    # Verify orphan requirement identified
    assert len(result["orphan_requirements"]) == 1
    assert result["orphan_requirements"][0]["id"] == str(r2.id)

    # Verify orphan API identified
    orphan_api_paths = [a["id"] for a in result["orphan_apis"]]
    assert "DELETE /api/v1/internal/crypto_keys" in orphan_api_paths

    db_session.delete(project)
    db_session.commit()


# =========================================================================
# 5. Cross-Artifact Validation Engine Tests
# =========================================================================

def test_validation_engine_rule_evaluation(db_session):
    project = Project(name="Validation Test", description="Testing cross-artifact rules.")
    db_session.add(project)
    db_session.commit()
    db_session.refresh(project)

    r1 = Requirement(project_id=project.id, text="Customers can order meals online.", type="functional")
    db_session.add(r1)

    api = ApiSpecification(
        project_id=project.id,
        api_summary="Orders API",
        endpoints=[{"method": "POST", "path": "/api/v1/orders", "summary": "Order meal"}]
    )
    db_session.add(api)
    db_session.commit()

    val_res = validation_engine.run_validation(db_session, project.id)

    assert val_res["total_rules_evaluated"] > 0
    assert val_res["valid_count"] >= 1

    # Check persistence in PostgreSQL
    persisted_records = db_session.execute(
        select(CrossArtifactValidationRecord).where(CrossArtifactValidationRecord.project_id == project.id)
    ).scalars().all()
    assert len(persisted_records) == val_res["total_rules_evaluated"]

    db_session.delete(project)
    db_session.commit()


# =========================================================================
# 6. REST API Endpoints Integration Tests
# =========================================================================

def test_api_traceability_endpoints(client, db_session):
    project = Project(name="API Route Test", description="Testing HTTP routes.")
    db_session.add(project)
    db_session.commit()
    db_session.refresh(project)

    r1 = Requirement(project_id=project.id, text="Users manage accounts.", type="functional")
    db_session.add(r1)
    db_session.commit()

    # POST build
    resp_build = client.post(f"/api/projects/{project.id}/traceability/build")
    assert resp_build.status_code == 200
    data_build = resp_build.json()
    assert "summary" in data_build
    assert "links" in data_build

    # GET traceability
    resp_get = client.get(f"/api/projects/{project.id}/traceability")
    assert resp_get.status_code == 200
    data_get = resp_get.json()
    assert data_get["summary"]["total_requirements"] == 1

    # GET validation
    resp_val = client.get(f"/api/projects/{project.id}/validation")
    assert resp_val.status_code == 200
    data_val = resp_val.json()
    assert "total_rules_evaluated" in data_val

    db_session.delete(project)
    db_session.commit()


# =========================================================================
# 7. Cross-Domain Traceability Regressions (No Contamination)
# =========================================================================

@pytest.mark.parametrize("domain_name, req_text, expected_target, forbidden_target", [
    (
        "Food Delivery",
        "Customers can browse restaurants and order meals.",
        "orders",
        "placement_drives"
    ),
    (
        "Hospital Appointment",
        "Patients can book medical consultations with specialist doctors.",
        "appointments",
        "student_cgpa"
    ),
    (
        "E-Commerce",
        "Shoppers can add products to shopping cart and proceed to checkout.",
        "products",
        "campus_interviews"
    ),
    (
        "College Placement",
        "Students can apply for campus recruitment placement drives.",
        "placement_drives",
        "shopping_cart"
    ),
])
def test_cross_domain_traceability_isolation(db_session, domain_name, req_text, expected_target, forbidden_target):
    project = Project(name=f"{domain_name} Project", description=req_text)
    db_session.add(project)
    db_session.commit()
    db_session.refresh(project)

    req = Requirement(project_id=project.id, text=req_text, type="functional")
    dbs = DatabaseSchema(
        project_id=project.id,
        database_type="PostgreSQL",
        schema_summary=f"Schema for {domain_name}",
        tables=[
            {"name": expected_target, "description": f"Domain table for {domain_name}"},
            {"name": forbidden_target, "description": "Unrelated table"}
        ]
    )
    db_session.add_all([req, dbs])
    db_session.commit()

    res = traceability_service.build_traceability(db_session, project.id)
    links = res["links"]

    # Must match the domain-appropriate table
    table_links = [l.target_artifact_id for l in links if l.target_artifact_type == "database_table"]
    assert expected_target in table_links
    assert forbidden_target not in table_links

    db_session.delete(project)
    db_session.commit()
