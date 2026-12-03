from uuid import uuid4


def test_create_and_get_project(client):
    """Test creating a project via POST /api/projects and fetching it."""
    payload = {
        "name": "Smart College Placement Management System",
        "description": "Automated recruitment drive and student placement system.",
        "target_users": "Students, Recruiters, Placement Officers",
        "status": "draft"
    }
    response = client.post("/api/projects", json=payload)
    assert response.status_code == 201
    data = response.json()
    assert data["name"] == payload["name"]
    assert data["description"] == payload["description"]
    assert data["target_users"] == payload["target_users"]
    assert data["status"] == "draft"
    assert "id" in data
    assert data["requirement_count"] == 0

    project_id = data["id"]

    # Test GET /api/projects/{id}
    get_res = client.get(f"/api/projects/{project_id}")
    assert get_res.status_code == 200
    assert get_res.json()["id"] == project_id
    assert get_res.json()["name"] == payload["name"]


def test_list_projects(client):
    """Test GET /api/projects returns a list of projects."""
    p1 = client.post("/api/projects", json={"name": "Project Alpha"}).json()
    p2 = client.post("/api/projects", json={"name": "Project Beta"}).json()

    response = client.get("/api/projects")
    assert response.status_code == 200
    data = response.json()
    ids = [p["id"] for p in data]
    assert p1["id"] in ids
    assert p2["id"] in ids


def test_update_project(client):
    """Test PATCH /api/projects/{id} updates fields properly."""
    create_res = client.post("/api/projects", json={"name": "Old Name", "status": "draft"})
    project_id = create_res.json()["id"]

    update_res = client.patch(
        f"/api/projects/{project_id}",
        json={"name": "Updated Name", "status": "active"}
    )
    assert update_res.status_code == 200
    updated_data = update_res.json()
    assert updated_data["name"] == "Updated Name"
    assert updated_data["status"] == "active"


def test_delete_project(client):
    """Test DELETE /api/projects/{id} deletes project and returns 204."""
    create_res = client.post("/api/projects", json={"name": "To Delete"})
    project_id = create_res.json()["id"]

    del_res = client.delete(f"/api/projects/{project_id}")
    assert del_res.status_code == 204

    # Verify 404 on subsequent get
    get_res = client.get(f"/api/projects/{project_id}")
    assert get_res.status_code == 404


def test_get_nonexistent_project(client):
    """Test GET /api/projects/{nonexistent_id} returns 404."""
    random_id = str(uuid4())
    response = client.get(f"/api/projects/{random_id}")
    assert response.status_code == 404
