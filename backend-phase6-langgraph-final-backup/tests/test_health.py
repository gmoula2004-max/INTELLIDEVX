def test_health_endpoint(client):
    """Test GET /health returns HTTP 200 and expected status/service payload."""
    response = client.get("/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "ok"
    assert data["service"] == "IntelliDevX Backend"


def test_root_endpoint(client):
    """Test GET / returns HTTP 200 and root welcome payload."""
    response = client.get("/")
    assert response.status_code == 200
    data = response.json()
    assert "message" in data
    assert data["service"] == "IntelliDevX Backend"
    assert data["version"] == "1.0.0"


def test_docs_endpoint(client):
    """Test GET /docs returns HTTP 200 Swagger UI."""
    response = client.get("/docs")
    assert response.status_code == 200
    assert "text/html" in response.headers["content-type"]


def test_openapi_json(client):
    """Test GET /openapi.json returns HTTP 200 OpenAPI schema."""
    response = client.get("/openapi.json")
    assert response.status_code == 200
    schema = response.json()
    assert schema["info"]["title"] == "IntelliDevX Backend"
    assert schema["info"]["version"] == "1.0.0"
    assert "/health" in schema["paths"]
    assert "/api/projects" in schema["paths"]
    assert "/api/projects/{project_id}/requirements" in schema["paths"]
    assert "/api/agents/run" in schema["paths"]
