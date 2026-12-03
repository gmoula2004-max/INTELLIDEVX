import json
import pytest
from uuid import UUID, uuid4
from fastapi.testclient import TestClient

from app.models.project import Project
from app.models.requirement import Requirement
from app.models.architecture import Architecture
from app.models.database_schema import DatabaseSchema
from app.models.api_specification import ApiSpecification
from app.models.security_audit import SecurityAudit
from app.models.project_plan import ProjectPlan
from app.models.srs_document import SrsDocument
from app.models.agent_activity import AgentActivity


FORBIDDEN_PLACEMENT_TERMS = [
    "Placement Officer",
    "Recruiter",
    "Placement Drive",
    "CGPA",
    "SIS"
]


import re

def _assert_no_forbidden_terms(data_dict, forbidden_terms, context_name):
    text_dump = json.dumps(data_dict)
    for term in forbidden_terms:
        pattern = r'\b' + re.escape(term) + r'\b'
        assert not re.search(pattern, text_dump, re.IGNORECASE), (
            f"Forbidden domain term '{term}' was found in {context_name}!"
        )


def test_agent_run_invalid_project(client):
    """POST /api/agents/run with invalid project UUID returns 404."""
    fake_id = str(uuid4())
    res = client.post("/api/agents/run", json={"project_id": fake_id, "agent": "ada"})
    assert res.status_code == 404
    assert "not found" in res.json()["detail"].lower()


def test_agent_run_invalid_agent_name(client):
    """POST /api/agents/run with invalid agent returns 422."""
    p_res = client.post("/api/projects", json={"name": "Test App", "description": "Test description."})
    project_id = p_res.json()["id"]

    res = client.post("/api/agents/run", json={"project_id": project_id, "agent": "nonexistent_agent"})
    assert res.status_code == 422
    assert "unsupported agent" in res.json()["detail"].lower()


def test_agent_run_dependency_error(client):
    """POST /api/agents/run with downstream agent before ada returns 400."""
    p_res = client.post("/api/projects", json={"name": "Test App", "description": "Test description."})
    project_id = p_res.json()["id"]

    res = client.post("/api/agents/run", json={"project_id": project_id, "agent": "atlas"})
    assert res.status_code == 400
    assert "has no requirements" in res.json()["detail"].lower()


def test_individual_agent_execution_and_persistence_pipeline(client, db_session):
    """
    Execute all 8 agents individually via POST /api/agents/run in SDLC order.
    Verify that each agent succeeds, persists to PostgreSQL, and can be retrieved.
    """
    problem = "Build an online food delivery system where customers can browse restaurants, order meals, make payments, and track deliveries."
    p_res = client.post("/api/projects", json={
        "name": "QuickBite Delivery",
        "description": problem,
        "target_users": "Customers and Couriers"
    })
    assert p_res.status_code == 201
    project_id = p_res.json()["id"]

    project_uuid = UUID(project_id)

    # 0. Verify canonical blueprint is accessible for this project
    bp_res = client.get(f"/api/projects/{project_id}/blueprint")
    assert bp_res.status_code == 200
    bp_data = bp_res.json()
    assert "blueprint" in bp_data
    assert "food" in bp_data["blueprint"]["domain"].lower() or "delivery" in bp_data["blueprint"]["domain"].lower()

    # 1. Execute Ada individually
    ada_res = client.post("/api/agents/run", json={"project_id": project_id, "agent": "ada"})
    assert ada_res.status_code == 200
    ada_data = ada_res.json()
    assert ada_data["success"] is True
    assert ada_data["agent"] == "ada"
    assert ada_data["output"] is not None

    # Check Ada DB persistence
    reqs_in_db = db_session.query(Requirement).filter(Requirement.project_id == project_uuid).all()
    assert len(reqs_in_db) > 0

    # 2. Execute Iris individually
    iris_res = client.post("/api/agents/run", json={"project_id": project_id, "agent": "iris"})
    assert iris_res.status_code == 200
    iris_data = iris_res.json()
    assert iris_data["success"] is True
    assert iris_data["agent"] == "iris"

    # 3. Execute Atlas individually
    atlas_res = client.post("/api/agents/run", json={"project_id": project_id, "agent": "atlas"})
    assert atlas_res.status_code == 200
    atlas_data = atlas_res.json()
    assert atlas_data["success"] is True
    assert atlas_data["agent"] == "atlas"

    # Check Atlas DB persistence
    arch_in_db = db_session.query(Architecture).filter(Architecture.project_id == project_uuid).first()
    assert arch_in_db is not None
    assert arch_in_db.architecture_style != ""

    # 4. Execute Nova individually
    nova_res = client.post("/api/agents/run", json={"project_id": project_id, "agent": "nova"})
    assert nova_res.status_code == 200
    nova_data = nova_res.json()
    assert nova_data["success"] is True
    assert nova_data["agent"] == "nova"

    # Check Nova DB persistence
    schema_in_db = db_session.query(DatabaseSchema).filter(DatabaseSchema.project_id == project_uuid).first()
    assert schema_in_db is not None
    assert len(schema_in_db.tables) > 0

    # 5. Execute Flux individually
    flux_res = client.post("/api/agents/run", json={"project_id": project_id, "agent": "flux"})
    assert flux_res.status_code == 200
    flux_data = flux_res.json()
    assert flux_data["success"] is True
    assert flux_data["agent"] == "flux"

    # Check Flux DB persistence
    api_in_db = db_session.query(ApiSpecification).filter(ApiSpecification.project_id == project_uuid).first()
    assert api_in_db is not None
    assert len(api_in_db.endpoints) > 0

    # 6. Execute Sentinel individually
    sentinel_res = client.post("/api/agents/run", json={"project_id": project_id, "agent": "sentinel"})
    assert sentinel_res.status_code == 200
    sentinel_data = sentinel_res.json()
    assert sentinel_data["success"] is True
    assert sentinel_data["agent"] == "sentinel"

    # Check Sentinel DB persistence
    sec_in_db = db_session.query(SecurityAudit).filter(SecurityAudit.project_id == project_uuid).first()
    assert sec_in_db is not None

    # 7. Execute Orion individually
    orion_res = client.post("/api/agents/run", json={"project_id": project_id, "agent": "orion"})
    assert orion_res.status_code == 200
    orion_data = orion_res.json()
    assert orion_data["success"] is True
    assert orion_data["agent"] == "orion"

    # Check Orion DB persistence
    plan_in_db = db_session.query(ProjectPlan).filter(ProjectPlan.project_id == project_uuid).first()
    assert plan_in_db is not None
    assert len(plan_in_db.sprints) > 0

    # 8. Execute Scribe individually
    scribe_res = client.post("/api/agents/run", json={"project_id": project_id, "agent": "scribe"})
    assert scribe_res.status_code == 200
    scribe_data = scribe_res.json()
    assert scribe_data["success"] is True
    assert scribe_data["agent"] == "scribe"

    # Check Scribe DB persistence
    srs_in_db = db_session.query(SrsDocument).filter(SrsDocument.project_id == project_uuid).first()
    assert srs_in_db is not None

    # Verify all agent activities were persisted
    activities = db_session.query(AgentActivity).filter(AgentActivity.project_id == project_uuid).all()
    assert len(activities) >= 8
    activity_agents = {a.agent_name for a in activities}
    for agent in ["ada", "iris", "atlas", "nova", "flux", "sentinel", "orion", "scribe"]:
        assert agent in activity_agents

    # Verify domain cleanliness (negative assertions for Food Delivery)
    _assert_no_forbidden_terms(ada_data["output"], FORBIDDEN_PLACEMENT_TERMS, "Food Delivery Ada Output")
    _assert_no_forbidden_terms(atlas_data["output"], FORBIDDEN_PLACEMENT_TERMS, "Food Delivery Atlas Output")
    _assert_no_forbidden_terms(nova_data["output"], FORBIDDEN_PLACEMENT_TERMS, "Food Delivery Nova Output")
    _assert_no_forbidden_terms(flux_data["output"], FORBIDDEN_PLACEMENT_TERMS, "Food Delivery Flux Output")


def test_domain_regression_hospital_appointment(client, db_session):
    """
    Verify individual agent execution on Hospital Appointment domain.
    Must contain hospital terms and zero College Placement terms.
    """
    problem = "Build a hospital appointment system where patients book appointments with doctors and manage medical records."
    p_res = client.post("/api/projects", json={
        "name": "CarePoint Hospital",
        "description": problem,
        "target_users": "Patients and Doctors"
    })
    project_id = p_res.json()["id"]

    # Run Ada
    ada_res = client.post("/api/agents/run", json={"project_id": project_id, "agent": "ada"})
    assert ada_res.status_code == 200
    ada_data = ada_res.json()
    assert ada_data["success"] is True

    # Run Iris
    iris_res = client.post("/api/agents/run", json={"project_id": project_id, "agent": "iris"})
    assert iris_res.status_code == 200
    assert iris_res.json()["success"] is True

    # Run Atlas
    atlas_res = client.post("/api/agents/run", json={"project_id": project_id, "agent": "atlas"})
    assert atlas_res.status_code == 200
    atlas_data = atlas_res.json()

    # Negative assertion
    _assert_no_forbidden_terms(ada_data["output"], FORBIDDEN_PLACEMENT_TERMS, "Hospital Ada Output")
    _assert_no_forbidden_terms(atlas_data["output"], FORBIDDEN_PLACEMENT_TERMS, "Hospital Atlas Output")

    # Positive assertion: should have patient or doctor or appointment or medical
    dump = json.dumps(ada_data["output"]).lower()
    assert any(k in dump for k in ["patient", "doctor", "appointment", "medical", "hospital"])


def test_domain_regression_ecommerce(client, db_session):
    """
    Verify individual agent execution on E-Commerce domain.
    Must contain ecommerce terms and zero College Placement terms.
    """
    problem = "Build an e-commerce platform where customers browse products, add products to cart, place orders, and make payments."
    p_res = client.post("/api/projects", json={
        "name": "ShopSwift",
        "description": problem,
        "target_users": "Online Shoppers"
    })
    project_id = p_res.json()["id"]

    # Run Ada
    ada_res = client.post("/api/agents/run", json={"project_id": project_id, "agent": "ada"})
    assert ada_res.status_code == 200
    ada_data = ada_res.json()
    assert ada_data["success"] is True

    # Run Iris
    iris_res = client.post("/api/agents/run", json={"project_id": project_id, "agent": "iris"})
    assert iris_res.status_code == 200
    assert iris_res.json()["success"] is True

    # Run Atlas
    atlas_res = client.post("/api/agents/run", json={"project_id": project_id, "agent": "atlas"})
    assert atlas_res.status_code == 200
    atlas_data = atlas_res.json()

    # Negative assertion
    _assert_no_forbidden_terms(ada_data["output"], FORBIDDEN_PLACEMENT_TERMS, "E-Commerce Ada Output")
    _assert_no_forbidden_terms(atlas_data["output"], FORBIDDEN_PLACEMENT_TERMS, "E-Commerce Atlas Output")

    # Positive assertion
    dump = json.dumps(ada_data["output"]).lower()
    assert any(k in dump for k in ["product", "cart", "order", "payment", "customer"])


def test_college_placement_domain_still_works(client, db_session):
    """
    Verify that College Placement still generates appropriate college placement concepts
    when explicitly requested.
    """
    problem = "Build a college placement management system where students apply for drives, and placement officers manage recruiters and interviews."
    p_res = client.post("/api/projects", json={
        "name": "CampusPlacement",
        "description": problem,
        "target_users": "Students, Recruiters, and Placement Officers"
    })
    project_id = p_res.json()["id"]

    ada_res = client.post("/api/agents/run", json={"project_id": project_id, "agent": "ada"})
    assert ada_res.status_code == 200
    ada_data = ada_res.json()
    assert ada_data["success"] is True

    dump = json.dumps(ada_data["output"]).lower()
    assert any(k in dump for k in ["student", "placement", "recruiter", "drive", "interview"])
