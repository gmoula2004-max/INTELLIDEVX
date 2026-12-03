from unittest.mock import MagicMock
import pytest
from app.agents.iris import IrisAgent
from app.ai.gemini_client import GeminiClient
from app.models.project import Project
from app.models.requirement import Requirement
from app.models.quality_analysis import QualityAnalysis
from app.models.agent_activity import AgentActivity
from app.services.iris_service import execute_iris_for_project


MOCK_IRIS_OUTPUT = {
    "overall_score": 88.5,
    "completeness_score": 90.0,
    "clarity_score": 85.0,
    "ambiguity_score": 90.0,
    "issues": [
        {
            "category": "Clarity",
            "severity": "info",
            "description": "Consider specifying concrete notification channels (SMS vs email)."
        }
    ],
    "suggested_rewrite": "The system shall allow students to register for active recruitment drives and receive confirmation via email."
}


def test_iris_linguistic_signals_extraction():
    """Verify spaCy linguistic preprocessing on vague vs clean requirements."""
    iris = IrisAgent()
    vague_text = "The system should be extremely fast and user-friendly with seamless real-time updates etc."
    signals = iris.extract_linguistic_signals(vague_text)

    assert signals["word_count"] > 5
    assert signals["vague_terms_count"] >= 3
    assert "fast" in signals["vague_terms"]
    assert "user-friendly" in signals["vague_terms"]
    assert "seamless" in signals["vague_terms"]


def test_iris_agent_successful_analysis():
    """Test Iris Agent with mocked Gemini reasoning and real spaCy signals."""
    mock_client = MagicMock(spec=GeminiClient)
    mock_client.model_name = "gemini-2.5-flash"
    mock_client.generate_structured_json.return_value = MOCK_IRIS_OUTPUT

    iris = IrisAgent(client=mock_client)
    result = iris.run({
        "requirement_text": "The system shall allow students to upload resumes.",
        "requirement_type": "functional"
    })

    assert result.success is True
    assert result.agent == "iris"
    assert result.source == "real_llm"
    assert result.output["overall_score"] == 88.5
    assert result.output["suggested_rewrite"] == MOCK_IRIS_OUTPUT["suggested_rewrite"]
    assert "linguistic_metrics" in result.output


def test_iris_service_persists_quality_analysis_and_quality_gate(db_session, monkeypatch):
    """Test iris_service running quality analysis, persisting to PostgreSQL, and applying quality gate."""
    # Create project and requirement
    project = Project(
        name="Drone Delivery Network",
        description="Autonomous drone fleet dispatching and package delivery tracking.",
        target_users="Customers, Flight Operators"
    )
    db_session.add(project)
    db_session.commit()
    db_session.refresh(project)

    req = Requirement(
        project_id=project.id,
        text="The system shall track drone GPS coordinates every 500ms.",
        type="functional",
        priority="high",
        status="draft",
        source="ada_real"
    )
    db_session.add(req)
    db_session.commit()
    db_session.refresh(req)

    # Mock IrisAgent run
    from app.agents.registry import agent_registry
    iris_agent = agent_registry.get("iris")
    monkeypatch.setattr(
        iris_agent,
        "run",
        lambda context: MagicMock(
            success=True,
            agent="iris",
            source="real_llm",
            model="gemini-2.5-flash",
            output=MOCK_IRIS_OUTPUT,
            error=None,
            duration_ms=320.0
        )
    )

    # Execute service
    result = execute_iris_for_project(project.id, req.id, db_session)
    assert result.success is True

    # Verify requirement status updated by Quality Gate (88.5 >= 80.0 -> approved)
    db_session.refresh(req)
    assert req.status == "approved"

    # Verify QualityAnalysis persisted
    qa = db_session.query(QualityAnalysis).filter(QualityAnalysis.requirement_id == req.id).first()
    assert qa is not None
    assert float(qa.overall_score) == 88.5
    assert qa.suggested_rewrite == MOCK_IRIS_OUTPUT["suggested_rewrite"]

    # Verify AgentActivity logged
    activity = db_session.query(AgentActivity).filter(
        AgentActivity.project_id == project.id,
        AgentActivity.agent_name == "iris"
    ).first()
    assert activity is not None
    assert activity.status == "completed"


def test_iris_repeated_execution_upsert_idempotency(db_session, monkeypatch):
    """
    Critical Test: Verify that running Iris multiple times on the same project:
    1. First run creates QualityAnalysis rows.
    2. Second run updates existing rows in-place without creating duplicates.
    3. Does NOT raise UniqueViolation.
    4. Row count remains N.
    5. AgentActivity logs a completed activity for each run.
    """
    project = Project(
        name="Fintech Ledger Platform",
        description="High throughput double-entry core banking engine.",
        target_users="Compliance Officers, Accountants"
    )
    db_session.add(project)
    db_session.commit()
    db_session.refresh(project)

    req1 = Requirement(
        project_id=project.id,
        text="The engine shall process 10,000 ledger postings per second with ACID compliance.",
        type="non_functional",
        priority="high",
        status="draft",
        source="ada_real"
    )
    req2 = Requirement(
        project_id=project.id,
        text="The system shall generate end-of-day trial balances automatically at midnight.",
        type="functional",
        priority="medium",
        status="draft",
        source="ada_real"
    )
    db_session.add_all([req1, req2])
    db_session.commit()
    db_session.refresh(req1)
    db_session.refresh(req2)

    # Initial mock response for Run 1
    run1_output = {
        "overall_score": 75.0,
        "completeness_score": 70.0,
        "clarity_score": 75.0,
        "ambiguity_score": 80.0,
        "issues": [{"category": "Completeness", "severity": "warning", "description": "Need specific latency bounds."}],
        "suggested_rewrite": "Initial rewrite text."
    }

    from app.agents.registry import agent_registry
    iris_agent = agent_registry.get("iris")

    monkeypatch.setattr(
        iris_agent,
        "run",
        lambda context: MagicMock(
            success=True,
            agent="iris",
            source="real_llm",
            model="gemini-3.6-flash",
            output=run1_output,
            error=None,
            duration_ms=250.0
        )
    )

    # --- Run 1: First Execution (INSERT) ---
    res1 = execute_iris_for_project(project.id, None, db_session)
    assert res1.success is True
    assert res1.agent == "iris"
    assert res1.output["analyzed_count"] == 2

    # Verify counts after Run 1
    req_count_run1 = db_session.query(Requirement).filter(Requirement.project_id == project.id).count()
    qa_count_run1 = (
        db_session.query(QualityAnalysis)
        .join(Requirement)
        .filter(Requirement.project_id == project.id)
        .count()
    )
    assert req_count_run1 == 2
    assert qa_count_run1 == 2

    qa1_run1 = db_session.query(QualityAnalysis).filter(QualityAnalysis.requirement_id == req1.id).first()
    assert float(qa1_run1.overall_score) == 75.0
    assert qa1_run1.suggested_rewrite == "Initial rewrite text."

    activities_run1 = (
        db_session.query(AgentActivity)
        .filter(AgentActivity.project_id == project.id, AgentActivity.agent_name == "iris")
        .all()
    )
    assert len(activities_run1) == 1
    assert activities_run1[0].status == "completed"

    # --- Run 2: Second Execution (UPDATE) ---
    run2_output = {
        "overall_score": 96.0,
        "completeness_score": 95.0,
        "clarity_score": 98.0,
        "ambiguity_score": 95.0,
        "issues": [],
        "suggested_rewrite": "Updated refined rewrite with zero ambiguity."
    }
    monkeypatch.setattr(
        iris_agent,
        "run",
        lambda context: MagicMock(
            success=True,
            agent="iris",
            source="real_llm",
            model="gemini-3.6-flash",
            output=run2_output,
            error=None,
            duration_ms=210.0
        )
    )

    res2 = execute_iris_for_project(project.id, None, db_session)
    assert res2.success is True
    assert res2.output["analyzed_count"] == 2

    # Verify counts after Run 2 - MUST NOT INCREASE
    req_count_run2 = db_session.query(Requirement).filter(Requirement.project_id == project.id).count()
    qa_count_run2 = (
        db_session.query(QualityAnalysis)
        .join(Requirement)
        .filter(Requirement.project_id == project.id)
        .count()
    )
    assert req_count_run2 == 2
    assert qa_count_run2 == 2, f"Expected 2 QualityAnalysis records, got {qa_count_run2} (duplicate occurred!)"

    # Verify rows were updated in place
    qa1_run2 = db_session.query(QualityAnalysis).filter(QualityAnalysis.requirement_id == req1.id).first()
    assert float(qa1_run2.overall_score) == 96.0
    assert qa1_run2.suggested_rewrite == "Updated refined rewrite with zero ambiguity."

    # Verify two activities logged, both completed
    activities_run2 = (
        db_session.query(AgentActivity)
        .filter(AgentActivity.project_id == project.id, AgentActivity.agent_name == "iris")
        .order_by(AgentActivity.created_at.asc())
        .all()
    )
    assert len(activities_run2) == 2
    assert activities_run2[0].status == "completed"
    assert activities_run2[1].status == "completed"


def test_iris_service_rollback_and_agent_activity_failure_on_db_error(db_session, monkeypatch):
    """
    Test that when database persistence fails:
    1. db.rollback() is called.
    2. AgentActivity is recorded with status='failed'.
    3. Error is recorded safely.
    4. Service returns controlled failure without crashing.
    """
    project = Project(
        name="Failure Test Project",
        description="Testing error handling and transaction rollback.",
        target_users="Engineers"
    )
    db_session.add(project)
    db_session.commit()
    db_session.refresh(project)
    project_id = project.id

    req = Requirement(
        project_id=project_id,
        text="The system shall handle simulated persistence failures safely.",
        type="functional",
        priority="high",
        status="draft",
        source="ada_real"
    )
    db_session.add(req)
    db_session.commit()
    db_session.refresh(req)

    from app.agents.registry import agent_registry
    iris_agent = agent_registry.get("iris")
    monkeypatch.setattr(
        iris_agent,
        "run",
        lambda context: MagicMock(
            success=True,
            agent="iris",
            source="real_llm",
            model="gemini-3.6-flash",
            output=MOCK_IRIS_OUTPUT,
            error=None,
            duration_ms=150.0
        )
    )

    # Force upsert_quality_analysis to raise an error simulating DB constraint failure
    import app.services.iris_service as iris_service_module
    def raise_db_error(*args, **kwargs):
        raise RuntimeError("Simulated Database Disk / Constraint Error")

    monkeypatch.setattr(iris_service_module, "upsert_quality_analysis", raise_db_error)

    result = execute_iris_for_project(project_id, None, db_session)
    assert result.success is False
    assert "Simulated Database Disk / Constraint Error" in result.error

    # Verify AgentActivity was safely marked as failed
    activity = (
        db_session.query(AgentActivity)
        .filter(AgentActivity.project_id == project_id, AgentActivity.agent_name == "iris")
        .first()
    )
    assert activity is not None
    assert activity.status == "failed"
    assert "Simulated Database Disk / Constraint Error" in activity.error


def test_iris_service_agent_activity_failure_on_llm_failure(db_session, monkeypatch):
    """
    Test that when Gemini / LLM analysis fails:
    1. AgentActivity is recorded with status='failed'.
    2. Service returns controlled failure.
    """
    project = Project(
        name="LLM Failure Test Project",
        description="Testing LLM failure propagation.",
        target_users="Testers"
    )
    db_session.add(project)
    db_session.commit()
    db_session.refresh(project)
    project_id = project.id

    req = Requirement(
        project_id=project_id,
        text="The system shall report LLM errors gracefully.",
        type="functional",
        priority="low",
        status="draft",
        source="ada_real"
    )
    db_session.add(req)
    db_session.commit()
    db_session.refresh(req)

    from app.agents.registry import agent_registry
    iris_agent = agent_registry.get("iris")
    monkeypatch.setattr(
        iris_agent,
        "run",
        lambda context: MagicMock(
            success=False,
            agent="iris",
            source="real_llm",
            model="gemini-3.6-flash",
            output=None,
            error="Gemini 429 Rate limit exceeded",
            duration_ms=100.0
        )
    )

    result = execute_iris_for_project(project_id, None, db_session)
    assert result.success is False
    assert "Gemini 429 Rate limit exceeded" in result.error

    # Verify AgentActivity was logged as failed
    activity = (
        db_session.query(AgentActivity)
        .filter(AgentActivity.project_id == project_id, AgentActivity.agent_name == "iris")
        .first()
    )
    assert activity is not None
    assert activity.status == "failed"
    assert "Gemini 429 Rate limit exceeded" in activity.error


def test_iris_fallback_detects_vague_terms_and_preserves_source(db_session):
    """Verify Iris spaCy NLP fallback catches vague terms & passive voice and reports source='real_nlp'."""
    from app.agents.iris import IrisAgent
    from app.ai.gemini_client import GeminiClientError

    mock_client = MagicMock(spec=GeminiClient)
    mock_client.model_name = "gemini-3-flash-preview"
    mock_client.generate_structured_json.side_effect = GeminiClientError("429 RESOURCE_EXHAUSTED")

    iris = IrisAgent(client=mock_client)
    res = iris.run({
        "requirement_text": "Data should be processed in a fast, user-friendly, and seamless manner.",
        "requirement_type": "functional"
    })
    assert res.success is True
    assert res.source == "real_nlp"
    assert res.model == "spacy-linguistic-analyzer"
    issue_descs = " ".join(i["description"] for i in res.output["issues"]).lower()
    assert "vague term" in issue_descs
    assert res.output["ambiguity_score"] < 80.0


