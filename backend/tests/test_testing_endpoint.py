from uuid import uuid4
from unittest.mock import patch


def test_get_and_generate_test_cases(client, monkeypatch):
    """Test generating and fetching test cases for a project."""
    # Ensure offline heuristic generation is used in test
    monkeypatch.setattr("app.services.testing_service.gemini_client._api_key", None)

    # 1. Create project
    proj_res = client.post("/api/projects", json={
        "name": "Placement Test Project",
        "description": "College placement testing module."
    })
    assert proj_res.status_code == 201
    project_id = proj_res.json()["id"]

    # 2. Add sample requirements
    req_res = client.post(f"/api/projects/{project_id}/requirements", json={
        "text": "The system shall allow students to register and submit placement applications.",
        "type": "functional",
        "priority": "high"
    })
    assert req_res.status_code == 201

    # 3. GET /api/projects/{id}/test-cases (triggers auto-generation)
    cases_res = client.get(f"/api/projects/{project_id}/test-cases")
    assert cases_res.status_code == 200
    cases = cases_res.json()
    assert len(cases) > 0

    first_case = cases[0]
    assert "test_case_id" in first_case
    assert "scenario" in first_case
    assert "expected_result" in first_case
    assert first_case["priority"] in ["high", "medium", "low"]
    assert first_case["test_type"] in ["functional", "negative", "validation", "boundary", "security"]

    # 4. POST /api/projects/{id}/test-cases/generate
    regen_res = client.post(f"/api/projects/{project_id}/test-cases/generate")
    assert regen_res.status_code == 200
    regen_cases = regen_res.json()
    assert len(regen_cases) > 0

    # Verify all 4 test specification categories are produced in deterministic QA Engine
    test_types = {tc["test_type"] for tc in regen_cases}
    assert {"functional", "negative", "boundary", "security"}.issubset(test_types)
    assert any(tc.get("requirement_id") == "FR-001" for tc in regen_cases)


def test_test_cases_404_on_unknown_project(client):
    """Test 404 response on non-existent project UUID."""
    fake_id = str(uuid4())
    res = client.get(f"/api/projects/{fake_id}/test-cases")
    assert res.status_code == 404
