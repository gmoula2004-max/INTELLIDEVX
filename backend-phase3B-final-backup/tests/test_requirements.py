from uuid import uuid4


def test_create_and_list_requirements(client):
    """Test creating requirements for a project and listing them."""
    # Create project first
    p_res = client.post("/api/projects", json={"name": "Placement Portal"})
    project_id = p_res.json()["id"]

    # Create functional requirement
    req1_payload = {
        "text": "The system shall allow students to upload resume PDFs.",
        "type": "functional",
        "priority": "high",
        "source": "ada_real"
    }
    r1 = client.post(f"/api/projects/{project_id}/requirements", json=req1_payload)
    assert r1.status_code == 201
    data1 = r1.json()
    assert data1["text"] == req1_payload["text"]
    assert data1["type"] == "functional"
    assert data1["source"] == "ada_real"
    assert data1["project_id"] == project_id

    # Create user story requirement
    req2_payload = {
        "text": "As a student, I want to view upcoming interview schedules.",
        "type": "user_story",
        "priority": "medium",
        "source": "manual"
    }
    r2 = client.post(f"/api/projects/{project_id}/requirements", json=req2_payload)
    assert r2.status_code == 201

    # List requirements for project
    list_res = client.get(f"/api/projects/{project_id}/requirements")
    assert list_res.status_code == 200
    reqs = list_res.json()
    assert len(reqs) == 2


def test_requirement_validation_and_not_found(client):
    """Test validation errors for invalid type or non-existent project."""
    # Non-existent project
    random_proj_id = str(uuid4())
    res = client.post(
        f"/api/projects/{random_proj_id}/requirements",
        json={"text": "Test requirement", "type": "functional", "source": "manual"}
    )
    assert res.status_code == 404

    # Valid project but invalid type
    p_res = client.post("/api/projects", json={"name": "Test Project"})
    project_id = p_res.json()["id"]

    res_invalid_type = client.post(
        f"/api/projects/{project_id}/requirements",
        json={"text": "Test", "type": "invalid_type", "source": "manual"}
    )
    assert res_invalid_type.status_code == 422


def test_update_and_delete_requirement(client):
    """Test updating and deleting a requirement."""
    p_res = client.post("/api/projects", json={"name": "Test Project"})
    project_id = p_res.json()["id"]

    r_res = client.post(
        f"/api/projects/{project_id}/requirements",
        json={"text": "Initial text", "type": "functional", "source": "manual"}
    )
    req_id = r_res.json()["id"]

    # Test GET single requirement
    single_res = client.get(f"/api/requirements/{req_id}")
    assert single_res.status_code == 200
    assert single_res.json()["id"] == req_id

    # Test PATCH requirement
    patch_res = client.patch(
        f"/api/projects/{project_id}/requirements/{req_id}",
        json={"text": "Updated text", "priority": "high", "status": "verified"}
    )
    assert patch_res.status_code == 200
    assert patch_res.json()["text"] == "Updated text"
    assert patch_res.json()["priority"] == "high"
    assert patch_res.json()["status"] == "verified"

    # Test DELETE requirement
    del_res = client.delete(f"/api/projects/{project_id}/requirements/{req_id}")
    assert del_res.status_code == 204

    # Verify deleted
    get_after_del = client.get(f"/api/requirements/{req_id}")
    assert get_after_del.status_code == 404
