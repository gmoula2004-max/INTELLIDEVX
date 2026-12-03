from unittest.mock import MagicMock
import pytest
from app.agents.ada import AdaAgent
from app.ai.gemini_client import GeminiClient, GeminiConfigurationError
from app.models.project import Project
from app.models.requirement import Requirement
from app.models.agent_activity import AgentActivity
from app.services.ada_service import execute_ada_for_project


MOCK_ADA_OUTPUT = {
    "project_summary": "An automated college placement system that streamlines drive scheduling and student applications.",
    "actors": ["Student", "Company Recruiter", "Placement Officer"],
    "functional_requirements": [
        {
            "text": "The system shall allow students to register for campus recruitment drives.",
            "type": "functional",
            "priority": "high",
            "source": "ada_real"
        },
        {
            "text": "The system shall allow recruiters to post job openings and filter eligible candidates.",
            "type": "functional",
            "priority": "high",
            "source": "ada_real"
        }
    ],
    "non_functional_requirements": [
        {
            "text": "The system shall process student application submissions within 2 seconds under peak load.",
            "type": "non_functional",
            "priority": "medium",
            "source": "ada_real"
        }
    ],
    "user_stories": [
        {
            "text": "As a student, I want to view upcoming interview schedules, so that I can prepare on time.",
            "type": "user_story",
            "priority": "high",
            "source": "ada_real"
        }
    ],
    "business_rules": [
        "Students with active backlogs cannot apply for Tier-1 companies."
    ],
    "assumptions": [
        "Students have institutional email IDs."
    ],
    "dependencies": [
        "College Student Information System (SIS)"
    ]
}


def test_ada_agent_successful_generation():
    """Test Ada Agent with mocked Gemini client generating valid structured JSON."""
    mock_client = MagicMock(spec=GeminiClient)
    mock_client.model_name = "gemini-2.5-flash"
    mock_client.generate_structured_json.return_value = MOCK_ADA_OUTPUT

    ada = AdaAgent(client=mock_client)
    result = ada.run({
        "project_name": "College Placement System",
        "description": "System for managing placement drives and student registrations.",
        "target_users": "Students, Recruiters"
    })

    assert result.success is True
    assert result.agent == "ada"
    assert result.source == "real_llm"
    assert result.model == "gemini-2.5-flash"
    assert result.output["project_summary"] == MOCK_ADA_OUTPUT["project_summary"]
    assert len(result.output["functional_requirements"]) == 2
    assert len(result.output["non_functional_requirements"]) == 1
    assert len(result.output["user_stories"]) == 1


def test_ada_agent_missing_description():
    """Test Ada returns error when description is missing."""
    ada = AdaAgent()
    result = ada.run({"project_name": "Test Project", "description": ""})
    assert result.success is False
    assert "Problem statement / description is required" in result.error


def test_ada_agent_missing_api_key():
    """Test Ada handles missing Gemini configuration error."""
    mock_client = MagicMock(spec=GeminiClient)
    mock_client.model_name = "gemini-2.5-flash"
    mock_client.generate_structured_json.side_effect = GeminiConfigurationError(
        "Gemini API is not configured."
    )

    ada = AdaAgent(client=mock_client)
    result = ada.run({
        "project_name": "Test Project",
        "description": "Some description."
    })
    assert result.success is False
    assert "Gemini API is not configured" in result.error


def test_ada_service_persists_requirements_and_activity(db_session, monkeypatch):
    """Test ada_service orchestrating Ada, saving to PostgreSQL, and logging AgentActivity."""
    # Create project in DB
    project = Project(
        name="Smart Hospital System",
        description="Patient appointment booking and doctor scheduling system.",
        target_users="Patients, Doctors, Admins"
    )
    db_session.add(project)
    db_session.commit()
    db_session.refresh(project)

    # Mock AdaAgent run
    from app.agents.registry import agent_registry
    ada_agent = agent_registry.get("ada")
    monkeypatch.setattr(
        ada_agent,
        "run",
        lambda context: MagicMock(
            success=True,
            agent="ada",
            source="real_llm",
            model="gemini-2.5-flash",
            output=MOCK_ADA_OUTPUT,
            error=None,
            duration_ms=450.0
        )
    )

    # Execute service
    result = execute_ada_for_project(project.id, db_session)
    assert result.success is True

    # Verify requirements were persisted into PostgreSQL
    saved_reqs = db_session.query(Requirement).filter(Requirement.project_id == project.id).all()
    assert len(saved_reqs) == 4  # 2 functional + 1 non_functional + 1 user_story
    for r in saved_reqs:
        assert r.source == "ada_real"

    # Verify AgentActivity was logged
    activity = db_session.query(AgentActivity).filter(AgentActivity.project_id == project.id).first()
    assert activity is not None
    assert activity.agent_name == "ada"
    assert activity.status == "completed"
    assert activity.source == "real_llm"
