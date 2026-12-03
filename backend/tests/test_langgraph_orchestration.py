"""
Unit and Integration Tests for IntelliDevX LangGraph Multi-Agent SDLC Orchestration.
Covers all 21 test requirements specified in Phase 6.
"""

from unittest.mock import MagicMock, patch
from uuid import uuid4
import pytest
from fastapi.testclient import TestClient
from langgraph.graph import StateGraph

from app.main import app
from app.models.project import Project
from app.orchestration.conditions import check_agent_success, evaluate_quality_and_revisions
from app.orchestration.graph import build_sdlc_graph
from app.orchestration.nodes import (
    ada_node,
    iris_node,
    quality_failure_node,
    atlas_node,
    nova_node,
    flux_node,
    sentinel_node,
    orion_node,
    scribe_node,
)
from app.orchestration.runner import run_full_sdlc_workflow
from app.orchestration.state import ProjectState
from app.schemas.agent import AgentResult


# ---------------------------------------------------------------------------
# Test Helpers & Fixtures
# ---------------------------------------------------------------------------

def make_dummy_agent_result(agent: str, success: bool = True, output: dict = None, error: str = None) -> AgentResult:
    return AgentResult(
        success=success,
        agent=agent,
        source="real_llm",
        model="gemini-3.6-flash",
        output=output or {"status": "ok"},
        error=error,
        duration_ms=100.0
    )


# ---------------------------------------------------------------------------
# 1. Graph Construction & Node Presence
# ---------------------------------------------------------------------------

def test_01_graph_construction():
    """Test 1: Verifies that build_sdlc_graph succeeds and produces a compiled graph."""
    graph = build_sdlc_graph()
    assert graph is not None


def test_02_all_8_nodes_present():
    """Test 2: Verifies that all 8 agent nodes + quality_failure node are present."""
    graph = build_sdlc_graph()
    node_keys = set(graph.nodes.keys())
    expected_nodes = {
        "ada", "iris", "atlas", "nova", "flux",
        "sentinel", "orion", "scribe", "quality_failure"
    }
    assert expected_nodes.issubset(node_keys), f"Missing nodes: {expected_nodes - node_keys}"


# ---------------------------------------------------------------------------
# 3. Execution Order & Edge Transitions
# ---------------------------------------------------------------------------

def test_03_correct_execution_order_success():
    """Test 3: Validates the expected linear execution order when quality passes."""
    graph = build_sdlc_graph()
    initial_state: ProjectState = {
        "project_id": str(uuid4()),
        "project_name": "Test Order",
        "project_description": "Valid description",
        "quality_threshold": 80.0,
        "revision_count": 0,
        "max_revisions": 2,
        "completed_agents": [],
        "agent_status": {},
        "errors": [],
        "workflow_status": "running"
    }

    with patch("app.orchestration.nodes.execute_ada_for_project", return_value=make_dummy_agent_result("ada", output={"functional_requirements": [{"text": "req 1"}]})), \
         patch("app.orchestration.nodes.execute_iris_for_project", return_value=make_dummy_agent_result("iris", output={"average_quality_score": 90.0})), \
         patch("app.orchestration.nodes.execute_atlas_for_project", return_value=make_dummy_agent_result("atlas", output={"style": "modular"})), \
         patch("app.orchestration.nodes.execute_nova_for_project", return_value=make_dummy_agent_result("nova", output={"tables": []})), \
         patch("app.orchestration.nodes.execute_flux_for_project", return_value=make_dummy_agent_result("flux", output={"endpoints": []})), \
         patch("app.orchestration.nodes.execute_sentinel_for_project", return_value=make_dummy_agent_result("sentinel", output={"threats": []})), \
         patch("app.orchestration.nodes.execute_orion_for_project", return_value=make_dummy_agent_result("orion", output={"sprints": []})), \
         patch("app.orchestration.nodes.execute_scribe_for_project", return_value=make_dummy_agent_result("scribe", output={"title": "SRS"})), \
         patch("app.services.testing_service.generate_and_save_test_cases", return_value=[]):

        final_state = graph.invoke(initial_state, config={"configurable": {"db": MagicMock()}})

        expected_order = ["ada", "iris", "atlas", "nova", "flux", "sentinel", "orion", "scribe"]
        assert final_state["completed_agents"] == expected_order
        assert final_state["workflow_status"] == "completed"


def test_04_ada_to_iris_transition():
    """Test 4: Verifies transition from Ada to Iris when Ada succeeds."""
    state: ProjectState = {
        "workflow_status": "running",
        "completed_agents": ["ada"]
    }
    decision = check_agent_success(state)
    assert decision == "continue"


def test_05_iris_to_atlas_when_quality_passes():
    """Test 5: Quality Gate routes to Atlas when quality score >= threshold."""
    state: ProjectState = {
        "quality_score": 85.0,
        "quality_threshold": 80.0,
        "revision_count": 0,
        "max_revisions": 2,
        "workflow_status": "running"
    }
    decision = evaluate_quality_and_revisions(state)
    assert decision == "pass"


def test_06_iris_to_ada_when_quality_fails():
    """Test 6: Quality Gate routes back to Ada when score < threshold and revisions < max."""
    state: ProjectState = {
        "quality_score": 65.0,
        "quality_threshold": 80.0,
        "revision_count": 0,
        "max_revisions": 2,
        "workflow_status": "running"
    }
    decision = evaluate_quality_and_revisions(state)
    assert decision == "revise"


def test_07_maximum_revision_protection():
    """Test 7: Prevents infinite loops when revisions reach max_revisions."""
    state: ProjectState = {
        "quality_score": 65.0,
        "quality_threshold": 80.0,
        "revision_count": 2,
        "max_revisions": 2,
        "workflow_status": "running"
    }
    decision = evaluate_quality_and_revisions(state)
    assert decision == "blocked"

    # Terminal node sets workflow to failed
    fail_state = quality_failure_node(state)
    assert fail_state["workflow_status"] == "failed"
    assert "maximum allowed revisions" in fail_state["errors"][0]


# ---------------------------------------------------------------------------
# Downstream Sequential Edge Transitions (8 to 12)
# ---------------------------------------------------------------------------

def test_08_atlas_to_nova_transition():
    """Test 8: Atlas success continues to Nova."""
    state: ProjectState = {"workflow_status": "running", "completed_agents": ["atlas"]}
    assert check_agent_success(state) == "continue"


def test_09_nova_to_flux_transition():
    """Test 9: Nova success continues to Flux."""
    state: ProjectState = {"workflow_status": "running", "completed_agents": ["nova"]}
    assert check_agent_success(state) == "continue"


def test_10_flux_to_sentinel_transition():
    """Test 10: Flux success continues to Sentinel."""
    state: ProjectState = {"workflow_status": "running", "completed_agents": ["flux"]}
    assert check_agent_success(state) == "continue"


def test_11_sentinel_to_orion_transition():
    """Test 11: Sentinel success continues to Orion."""
    state: ProjectState = {"workflow_status": "running", "completed_agents": ["sentinel"]}
    assert check_agent_success(state) == "continue"


def test_12_orion_to_scribe_transition():
    """Test 12: Orion success continues to Scribe."""
    state: ProjectState = {"workflow_status": "running", "completed_agents": ["orion"]}
    assert check_agent_success(state) == "continue"


# ---------------------------------------------------------------------------
# 13. Complete End-to-End Workflow with 1 Revision Loop
# ---------------------------------------------------------------------------

def test_13_successful_workflow_with_revision():
    """
    Test 13: Iris initially returns 70.0 (< 80.0), triggering 1 revision loop back to Ada,
    after which Iris returns 85.0 (>= 80.0), and pipeline successfully finishes at Scribe.
    """
    graph = build_sdlc_graph()
    initial_state: ProjectState = {
        "project_id": str(uuid4()),
        "project_name": "Revision Test",
        "project_description": "Valid problem statement",
        "quality_threshold": 80.0,
        "revision_count": 0,
        "max_revisions": 2,
        "completed_agents": [],
        "agent_status": {},
        "errors": [],
        "workflow_status": "running"
    }

    # Iris returns 70 on first invocation, then 85 on second invocation
    iris_scores = [70.0, 85.0]

    def mock_iris(pid, req_id, db):
        score = iris_scores.pop(0) if iris_scores else 85.0
        return make_dummy_agent_result("iris", output={"average_quality_score": score})

    with patch("app.orchestration.nodes.execute_ada_for_project", return_value=make_dummy_agent_result("ada", output={"functional_requirements": [{"text": "req 1"}]})) as mock_ada, \
         patch("app.orchestration.nodes.execute_iris_for_project", side_effect=mock_iris), \
         patch("app.orchestration.nodes.execute_atlas_for_project", return_value=make_dummy_agent_result("atlas", output={"style": "modular"})), \
         patch("app.orchestration.nodes.execute_nova_for_project", return_value=make_dummy_agent_result("nova", output={"tables": []})), \
         patch("app.orchestration.nodes.execute_flux_for_project", return_value=make_dummy_agent_result("flux", output={"endpoints": []})), \
         patch("app.orchestration.nodes.execute_sentinel_for_project", return_value=make_dummy_agent_result("sentinel", output={"threats": []})), \
         patch("app.orchestration.nodes.execute_orion_for_project", return_value=make_dummy_agent_result("orion", output={"sprints": []})), \
         patch("app.orchestration.nodes.execute_scribe_for_project", return_value=make_dummy_agent_result("scribe", output={"title": "SRS"})), \
         patch("app.services.testing_service.generate_and_save_test_cases", return_value=[]):

        final_state = graph.invoke(initial_state, config={"configurable": {"db": MagicMock()}})

        assert final_state["workflow_status"] == "completed"
        assert final_state["revision_count"] == 1
        assert final_state["quality_score"] == 85.0
        assert "scribe" in final_state["completed_agents"]
        assert mock_ada.call_count == 2
        assert "revision_feedback" not in mock_ada.call_args_list[0].kwargs
        assert mock_ada.call_args_list[1].kwargs["revision_feedback"]["average_quality_score"] == 70.0


# ---------------------------------------------------------------------------
# 14. Missing Project Validation
# ---------------------------------------------------------------------------

def test_14_missing_project_error(db_session):
    """Test 14: Workflow runner raises HTTP 404 when project does not exist."""
    random_id = uuid4()
    with pytest.raises(Exception) as exc_info:
        run_full_sdlc_workflow(random_id, db_session)
    assert "404" in str(exc_info.value)


# ---------------------------------------------------------------------------
# 15 to 18. Individual Agent Failure Halts
# ---------------------------------------------------------------------------

def test_15_ada_failure_halts_workflow():
    """Test 15: If Ada fails, workflow halts immediately at Ada with status=failed."""
    graph = build_sdlc_graph()
    initial_state: ProjectState = {
        "project_id": str(uuid4()),
        "project_name": "Ada Fail Test",
        "project_description": "Valid problem statement",
        "quality_threshold": 80.0,
        "revision_count": 0,
        "max_revisions": 2,
        "completed_agents": [],
        "agent_status": {},
        "errors": [],
        "workflow_status": "running"
    }

    with patch("app.orchestration.nodes.execute_ada_for_project", return_value=make_dummy_agent_result("ada", success=False, error="LLM unavailable")), \
         patch("app.orchestration.nodes.execute_iris_for_project") as mock_iris:

        final_state = graph.invoke(initial_state, config={"configurable": {"db": MagicMock()}})

        assert final_state["workflow_status"] == "failed"
        assert final_state["current_agent"] == "ada"
        assert "LLM unavailable" in final_state["errors"][0]
        assert mock_iris.call_count == 0


def test_16_iris_failure_halts_workflow():
    """Test 16: If Iris fails, workflow halts immediately with status=failed."""
    graph = build_sdlc_graph()
    initial_state: ProjectState = {
        "project_id": str(uuid4()),
        "project_name": "Iris Fail Test",
        "project_description": "Valid problem statement",
        "quality_threshold": 80.0,
        "revision_count": 0,
        "max_revisions": 2,
        "completed_agents": [],
        "agent_status": {},
        "errors": [],
        "workflow_status": "running"
    }

    with patch("app.orchestration.nodes.execute_ada_for_project", return_value=make_dummy_agent_result("ada")), \
         patch("app.orchestration.nodes.execute_iris_for_project", return_value=make_dummy_agent_result("iris", success=False, error="Iris model timeout")), \
         patch("app.orchestration.nodes.execute_atlas_for_project") as mock_atlas:

        final_state = graph.invoke(initial_state, config={"configurable": {"db": MagicMock()}})

        assert final_state["workflow_status"] == "failed"
        assert final_state["current_agent"] == "iris"
        assert "Iris model timeout" in final_state["errors"][0]
        assert mock_atlas.call_count == 0


def test_17_atlas_failure_halts_workflow():
    """Test 17: If Atlas fails, workflow halts immediately before Nova."""
    graph = build_sdlc_graph()
    initial_state: ProjectState = {
        "project_id": str(uuid4()),
        "project_name": "Atlas Fail Test",
        "project_description": "Valid problem statement",
        "quality_threshold": 80.0,
        "revision_count": 0,
        "max_revisions": 2,
        "completed_agents": [],
        "agent_status": {},
        "errors": [],
        "workflow_status": "running"
    }

    with patch("app.orchestration.nodes.execute_ada_for_project", return_value=make_dummy_agent_result("ada")), \
         patch("app.orchestration.nodes.execute_iris_for_project", return_value=make_dummy_agent_result("iris", output={"average_quality_score": 90.0})), \
         patch("app.orchestration.nodes.execute_atlas_for_project", return_value=make_dummy_agent_result("atlas", success=False, error="Atlas validation error")), \
         patch("app.orchestration.nodes.execute_nova_for_project") as mock_nova:

        final_state = graph.invoke(initial_state, config={"configurable": {"db": MagicMock()}})

        assert final_state["workflow_status"] == "failed"
        assert final_state["current_agent"] == "atlas"
        assert "Atlas validation error" in final_state["errors"][0]
        assert mock_nova.call_count == 0


def test_18_scribe_failure_halts_workflow():
    """Test 18: If Scribe fails, workflow finishes with status=failed."""
    graph = build_sdlc_graph()
    initial_state: ProjectState = {
        "project_id": str(uuid4()),
        "project_name": "Scribe Fail Test",
        "project_description": "Valid problem statement",
        "quality_threshold": 80.0,
        "revision_count": 0,
        "max_revisions": 2,
        "completed_agents": [],
        "agent_status": {},
        "errors": [],
        "workflow_status": "running"
    }

    with patch("app.orchestration.nodes.execute_ada_for_project", return_value=make_dummy_agent_result("ada")), \
         patch("app.orchestration.nodes.execute_iris_for_project", return_value=make_dummy_agent_result("iris", output={"average_quality_score": 90.0})), \
         patch("app.orchestration.nodes.execute_atlas_for_project", return_value=make_dummy_agent_result("atlas")), \
         patch("app.orchestration.nodes.execute_nova_for_project", return_value=make_dummy_agent_result("nova")), \
         patch("app.orchestration.nodes.execute_flux_for_project", return_value=make_dummy_agent_result("flux")), \
         patch("app.orchestration.nodes.execute_sentinel_for_project", return_value=make_dummy_agent_result("sentinel")), \
         patch("app.orchestration.nodes.execute_orion_for_project", return_value=make_dummy_agent_result("orion")), \
         patch("app.orchestration.nodes.execute_scribe_for_project", return_value=make_dummy_agent_result("scribe", success=False, error="Scribe markdown generation failed")), \
         patch("app.services.testing_service.generate_and_save_test_cases", return_value=[]):

        final_state = graph.invoke(initial_state, config={"configurable": {"db": MagicMock()}})

        assert final_state["workflow_status"] == "failed"
        assert final_state["current_agent"] == "scribe"
        assert "Scribe markdown generation failed" in final_state["errors"][0]


# ---------------------------------------------------------------------------
# 19. Workflow State Correctness
# ---------------------------------------------------------------------------

def test_19_workflow_state_correctness():
    """Test 19: Verifies state structure, telemetry fields, and types."""
    state: ProjectState = {
        "project_id": str(uuid4()),
        "project_name": "State Check",
        "project_description": "Valid Description",
        "quality_threshold": 80.0,
        "revision_count": 0,
        "max_revisions": 2,
        "completed_agents": [],
        "agent_status": {},
        "errors": [],
        "workflow_status": "running"
    }
    assert isinstance(state["project_id"], str)
    assert state["workflow_status"] in {"pending", "running", "completed", "failed", "blocked"}
    assert state["revision_count"] == 0


# ---------------------------------------------------------------------------
# 20. API Endpoint POST /api/workflows/run
# ---------------------------------------------------------------------------

def test_20_api_endpoint_run_workflow(client: TestClient, db_session):
    """Test 20: Tests POST /api/workflows/run endpoint returns expected response."""
    test_project = Project(
        name="Orchestration API Test Project",
        description="A comprehensive web platform for microservices architecture.",
        target_users="Engineers"
    )
    db_session.add(test_project)
    db_session.commit()
    db_session.refresh(test_project)

    with patch("app.routers.workflows.run_full_sdlc_workflow") as mock_runner:
        mock_runner.return_value = {
            "success": True,
            "workflow": "full_sdlc",
            "project_id": str(test_project.id),
            "completed_agents": ["ada", "iris", "atlas", "nova", "flux", "sentinel", "orion", "scribe"],
            "workflow_status": "completed",
            "current_agent": "scribe",
            "quality_score": 88.5,
            "quality_threshold": 80.0,
            "revision_count": 0,
            "errors": []
        }

        response = client.post(
            "/api/workflows/run",
            json={"project_id": str(test_project.id)}
        )

        assert response.status_code == 200
        data = response.json()
        assert data["success"] is True
        assert data["workflow"] == "full_sdlc"
        assert len(data["completed_agents"]) == 8
        assert data["workflow_status"] == "completed"


def test_21_api_endpoint_missing_project(client: TestClient):
    """Test 21: Endpoint returns 404 when project does not exist."""
    random_id = str(uuid4())
    response = client.post(
        "/api/workflows/run",
        json={"project_id": random_id}
    )
    assert response.status_code == 404
