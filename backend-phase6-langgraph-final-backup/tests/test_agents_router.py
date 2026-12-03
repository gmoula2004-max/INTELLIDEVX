from unittest.mock import MagicMock
from uuid import uuid4
from fastapi.testclient import TestClient
from app.schemas.agent import AgentResult


def test_list_agents_endpoint(client):
    """Test GET /api/agents returns active and roadmap agents."""
    response = client.get("/api/agents")
    assert response.status_code == 200
    data = response.json()
    assert "active_agents" in data
    assert "roadmap_agents" in data
    active_names = [a["name"] for a in data["active_agents"]]
    assert "ada" in active_names
    assert "iris" in active_names
    assert "atlas" in active_names
    assert "nova" in active_names
    assert "flux" in active_names
    assert "sentinel" in active_names
    assert "orion" in active_names
    assert "scribe" in active_names
    assert len(data["roadmap_agents"]) == 0


def test_run_agent_unknown_agent(client):
    """Test POST /api/agents/run with unknown agent returns 422."""
    response = client.post(
        "/api/agents/run",
        json={"project_id": str(uuid4()), "agent": "unknown_bot"}
    )
    assert response.status_code == 422
    assert "Unknown or unsupported agent" in response.json()["detail"]


def test_run_agent_future_agent_returns_501(client, monkeypatch):
    """Test POST /api/agents/run returns 501 if an agent is configured in FUTURE_AGENTS."""
    import app.routers.agents as agents_router_module
    monkeypatch.setattr(agents_router_module, "FUTURE_AGENTS", {"future_architect"})
    response = client.post(
        "/api/agents/run",
        json={"project_id": str(uuid4()), "agent": "future_architect"}
    )
    assert response.status_code == 501
    assert "will be implemented in subsequent" in response.json()["detail"]





def test_run_ada_endpoint_success(client, monkeypatch):
    """Test POST /api/agents/run with agent='ada' executes and returns AgentResult."""
    # Create project first
    p_res = client.post(
        "/api/projects",
        json={"name": "Logistics Dispatch Portal", "description": "Automated route optimization and vehicle tracking."}
    )
    project_id = p_res.json()["id"]

    mock_result = AgentResult(
        success=True,
        agent="ada",
        source="real_llm",
        model="gemini-2.5-flash",
        output={
            "project_summary": "Summary",
            "actors": ["Dispatcher"],
            "functional_requirements": [{"text": "The system shall track vehicles.", "type": "functional", "priority": "high", "source": "ada_real"}],
            "non_functional_requirements": [],
            "user_stories": [],
            "business_rules": [],
            "assumptions": [],
            "dependencies": []
        },
        error=None,
        duration_ms=500.0
    )

    import app.routers.agents as agents_router_module
    monkeypatch.setattr(
        agents_router_module,
        "execute_ada_for_project",
        lambda project_id, db: mock_result
    )

    response = client.post(
        "/api/agents/run",
        json={"project_id": project_id, "agent": "ada"}
    )
    assert response.status_code == 200
    data = response.json()
    assert data["success"] is True
    assert data["agent"] == "ada"
    assert data["source"] == "real_llm"


def test_get_project_activities_endpoint(client):
    """Test GET /api/projects/{project_id}/activities returns activities history."""
    p_res = client.post(
        "/api/projects",
        json={"name": "Activity Test Project", "description": "Testing activity log."}
    )
    project_id = p_res.json()["id"]

    response = client.get(f"/api/projects/{project_id}/activities")
    assert response.status_code == 200
    assert isinstance(response.json(), list)
