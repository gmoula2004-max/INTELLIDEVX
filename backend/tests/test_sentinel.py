import uuid
from datetime import datetime, timezone
import pytest
from pydantic import ValidationError
from unittest.mock import MagicMock
from fastapi import HTTPException

from app.models.project import Project
from app.models.requirement import Requirement
from app.models.architecture import Architecture
from app.models.database_schema import DatabaseSchema
from app.models.api_specification import ApiSpecification
from app.models.security_audit import SecurityAudit
from app.models.agent_activity import AgentActivity
from app.schemas.agent import (
    SentinelOutputSchema,
    ThreatItem,
    SecurityFinding,
    AuthenticationReview,
    AuthorizationReview,
    AgentResult
)
from app.agents.sentinel import SentinelAgent
from app.services.sentinel_service import (
    execute_sentinel_for_project,
    get_security_audit_for_project
)


VALID_SENTINEL_OUTPUT = {
    "security_score": 85.5,
    "risk_level": "low",
    "threat_model": [
        {
            "threat_id": "THR-001",
            "category": "Spoofing",
            "description": "Adversary attempts to forge authentication token to impersonate user.",
            "attack_vector": "Stolen JWT secret or weakly signed bearer token",
            "affected_component": "API Gateway / Auth Service",
            "likelihood": "Medium",
            "impact": "High",
            "severity": "High",
            "mitigation": "Use RS256 asymmetric keys with strict expiration and key rotation."
        },
        {
            "threat_id": "THR-002",
            "category": "Tampering",
            "description": "Attacker modifies application status or student GPA in transit.",
            "attack_vector": "Man-in-the-middle without mutual TLS or parameter tampering",
            "affected_component": "Applications API / Database",
            "likelihood": "Low",
            "impact": "High",
            "severity": "Medium",
            "mitigation": "Enforce strict schema validation and TLS 1.3 encryption."
        }
    ],
    "authentication_review": {
        "mechanism": "JWT Bearer Authentication with Refresh Tokens",
        "strengths": ["Stateless verification", "Standardized claims payload"],
        "weaknesses": ["Lack of token revocation blacklist", "Missing MFA specification"],
        "recommendations": ["Implement Redis-backed token revocation list", "Require MFA for administrative actions"]
    },
    "authorization_review": {
        "model": "Role-Based Access Control (RBAC)",
        "strengths": ["Clear role segregation across endpoints", "Principle of least privilege"],
        "weaknesses": ["Potential BOLA/IDOR risk on student record IDs without owner checks"],
        "recommendations": ["Enforce tenant-scoped resource ownership verification in service layer"]
    },
    "api_security_findings": [
        {
            "finding_id": "SEC-API-001",
            "category": "Rate Limiting",
            "title": "Missing Explicit Rate Limiting on Authentication Endpoints",
            "description": "Auth endpoints without rate limiting are susceptible to credential stuffing and brute force.",
            "severity": "Medium",
            "affected_artifact": "API",
            "evidence": "POST /api/v1/auth/login has no documented rate limit header",
            "recommendation": "Configure 5 req/min burst limiter on login routes."
        }
    ],
    "database_security_findings": [
        {
            "finding_id": "SEC-DB-001",
            "category": "Data Encryption",
            "title": "Sensitive Field Protection at Rest",
            "description": "Ensure passwords, credentials, and PII are salted and hashed or encrypted.",
            "severity": "High",
            "affected_artifact": "Database",
            "evidence": "Users table stores credential hashes",
            "recommendation": "Use Argon2id for password hashing and column-level encryption for PII."
        }
    ],
    "data_protection_findings": [
        {
            "finding_id": "SEC-DP-001",
            "category": "Transport Security",
            "title": "Enforce TLS 1.3 and HSTS",
            "description": "All inter-service and client communications must require TLS 1.3.",
            "severity": "Medium",
            "affected_artifact": "Architecture",
            "evidence": "Gateway communication policies",
            "recommendation": "Enable HSTS headers with preload."
        }
    ],
    "vulnerabilities": [
        {
            "vulnerability_id": "VULN-001",
            "name": "Broken Object Level Authorization (BOLA)",
            "description": "Direct object reference on resource IDs without authorization verification.",
            "severity": "High",
            "remediation": "Validate requesting user context against resource ownership."
        }
    ],
    "recommendations": [
        "Deploy a Web Application Firewall (WAF) to filter OWASP Top 10 exploits.",
        "Implement comprehensive audit logging for all privileged and administrative events."
    ],
    "compliance_considerations": [
        "OWASP Top 10 2021 compliance",
        "GDPR / Data privacy considerations for user PII",
        "SOC 2 Type II audit trail readiness"
    ],
    "security_summary": "Comprehensive executive summary of the software security posture, key risks, STRIDE threat profile, and defense-in-depth recommendations."
}


# ---------------------------------------------------------------------------
# 1-4: Schema Validation Tests
# ---------------------------------------------------------------------------

def test_sentinel_schema_validation():
    """1. Test that valid Sentinel output parses cleanly under strict Pydantic validation."""
    schema = SentinelOutputSchema.model_validate(VALID_SENTINEL_OUTPUT)
    assert schema.security_score == 85.5
    assert schema.risk_level == "low"
    assert len(schema.threat_model) == 2
    assert schema.threat_model[0].category == "Spoofing"
    assert schema.authentication_review.mechanism.startswith("JWT")
    assert len(schema.api_security_findings) == 1
    assert len(schema.database_security_findings) == 1
    assert len(schema.recommendations) == 2


def test_sentinel_invalid_security_score():
    """2. Test that security_score < 0 or > 100 raises a ValidationError."""
    invalid_low = {**VALID_SENTINEL_OUTPUT, "security_score": -5.0}
    with pytest.raises(ValidationError):
        SentinelOutputSchema.model_validate(invalid_low)

    invalid_high = {**VALID_SENTINEL_OUTPUT, "security_score": 105.0}
    with pytest.raises(ValidationError):
        SentinelOutputSchema.model_validate(invalid_high)


def test_sentinel_invalid_risk_level():
    """3. Test that an invalid risk_level raises a ValidationError."""
    invalid_risk = {**VALID_SENTINEL_OUTPUT, "risk_level": "catastrophic"}
    with pytest.raises(ValidationError):
        SentinelOutputSchema.model_validate(invalid_risk)


def test_sentinel_missing_required_fields():
    """4. Test that omitting required fields raises a ValidationError."""
    missing_summary = {k: v for k, v in VALID_SENTINEL_OUTPUT.items() if k != "security_summary"}
    with pytest.raises(ValidationError):
        SentinelOutputSchema.model_validate(missing_summary)

    missing_auth = {k: v for k, v in VALID_SENTINEL_OUTPUT.items() if k != "authentication_review"}
    with pytest.raises(ValidationError):
        SentinelOutputSchema.model_validate(missing_auth)


# ---------------------------------------------------------------------------
# 5-7: Sentinel Agent Tests
# ---------------------------------------------------------------------------

def test_sentinel_agent_success():
    """5. Test SentinelAgent successfully executes with mocked Gemini response."""
    mock_client = MagicMock()
    mock_client.model_name = "gemini-3.6-flash"
    mock_client.generate_structured_json.return_value = VALID_SENTINEL_OUTPUT

    agent = SentinelAgent(client=mock_client)
    context = {
        "project_name": "Secure Placement Portal",
        "description": "Comprehensive student placement management platform.",
        "requirements": [{"type": "functional", "priority": "high", "text": "Auth required"}],
        "architecture": {"architecture_style": "Modular Monolith"},
        "database_schema": {"tables": []},
        "api_specification": {"endpoints": []}
    }

    result = agent.run(context)
    assert result.success is True
    assert result.agent == "sentinel"
    assert result.source == "real_llm"
    assert result.model == "gemini-3.6-flash"
    assert result.output["security_score"] == 85.5
    assert result.output["risk_level"] == "low"
    assert result.error is None


def test_sentinel_agent_missing_context():
    """6. Test SentinelAgent returns failure when project name or description is missing."""
    mock_client = MagicMock()
    mock_client.model_name = "gemini-3.6-flash"
    agent = SentinelAgent(client=mock_client)

    res1 = agent.run({"project_name": ""})
    assert res1.success is False
    assert "Project name is required" in res1.error

    res2 = agent.run({"project_name": "Test", "description": "  "})
    assert res2.success is False
    assert "Problem statement / description is required" in res2.error


def test_sentinel_agent_gemini_failure():
    """7. Test SentinelAgent gracefully handles LLM generation failure."""
    mock_client = MagicMock()
    mock_client.model_name = "gemini-3.6-flash"
    mock_client.generate_structured_json.side_effect = Exception("API rate limit exceeded")

    agent = SentinelAgent(client=mock_client)
    context = {
        "project_name": "Secure Placement Portal",
        "description": "Comprehensive student placement management platform."
    }

    result = agent.run(context)
    assert result.success is False
    assert result.output is None
    assert "Sentinel execution failed" in result.error
    assert "API rate limit exceeded" in result.error


# ---------------------------------------------------------------------------
# 8-12: Dependency Validation Tests
# ---------------------------------------------------------------------------

def test_execute_sentinel_project_not_found(db_session):
    """8. Test execute_sentinel_for_project raises 404 when project does not exist."""
    random_id = uuid.uuid4()
    with pytest.raises(HTTPException) as exc_info:
        execute_sentinel_for_project(random_id, db_session)
    assert exc_info.value.status_code == 404


def test_execute_sentinel_missing_requirements(db_session):
    """9. Test execute_sentinel_for_project raises 400 when project has no Ada requirements."""
    project = Project(
        id=uuid.uuid4(),
        name="Empty Requirements Project",
        description="No requirements created yet.",
        created_at=datetime.now(timezone.utc)
    )
    db_session.add(project)
    db_session.commit()

    with pytest.raises(HTTPException) as exc_info:
        execute_sentinel_for_project(project.id, db_session)
    assert exc_info.value.status_code == 400
    assert "Ada requirements must exist" in exc_info.value.detail


def test_execute_sentinel_missing_architecture(db_session):
    """10. Test execute_sentinel_for_project raises 400 when project has no Atlas architecture."""
    project = Project(
        id=uuid.uuid4(),
        name="Missing Architecture Project",
        description="Requirements exist but Atlas has not run.",
        created_at=datetime.now(timezone.utc)
    )
    db_session.add(project)
    db_session.flush()

    req = Requirement(
        id=uuid.uuid4(),
        project_id=project.id,
        text="The system shall manage corporate campus recruitment drives.",
        type="functional",
        priority="high",
        created_at=datetime.now(timezone.utc)
    )
    db_session.add(req)
    db_session.commit()

    with pytest.raises(HTTPException) as exc_info:
        execute_sentinel_for_project(project.id, db_session)
    assert exc_info.value.status_code == 400
    assert "Atlas architecture must exist" in exc_info.value.detail


def test_execute_sentinel_missing_database_schema(db_session):
    """11. Test execute_sentinel_for_project raises 400 when project has no Nova database schema."""
    project = Project(
        id=uuid.uuid4(),
        name="Missing Database Schema Project",
        description="Architecture exists but Nova has not run.",
        created_at=datetime.now(timezone.utc)
    )
    db_session.add(project)
    db_session.flush()

    req = Requirement(
        id=uuid.uuid4(),
        project_id=project.id,
        text="The system shall manage corporate campus recruitment drives.",
        type="functional",
        priority="high",
        created_at=datetime.now(timezone.utc)
    )
    db_session.add(req)
    db_session.flush()

    arch = Architecture(
        id=uuid.uuid4(),
        project_id=project.id,
        architecture_style="Modular Monolith",
        architecture_pattern="Clean Architecture",
        components=[],
        services=[],
        frontend={},
        backend={},
        database={},
        external_integrations=[],
        technology_recommendations={},
        security_considerations=[],
        scalability_considerations=[],
        data_flow=[],
        architecture_summary="Atlas Architecture Summary",
        created_at=datetime.now(timezone.utc),
        updated_at=datetime.now(timezone.utc)
    )
    db_session.add(arch)
    db_session.commit()

    with pytest.raises(HTTPException) as exc_info:
        execute_sentinel_for_project(project.id, db_session)
    assert exc_info.value.status_code == 400
    assert "Nova database schema must exist" in exc_info.value.detail


def test_execute_sentinel_missing_api_specification(db_session):
    """12. Test execute_sentinel_for_project raises 400 when project has no Flux API specification."""
    project = Project(
        id=uuid.uuid4(),
        name="Missing API Spec Project",
        description="DB exists but Flux has not run.",
        created_at=datetime.now(timezone.utc)
    )
    db_session.add(project)
    db_session.flush()

    req = Requirement(
        id=uuid.uuid4(),
        project_id=project.id,
        text="The system shall manage corporate campus recruitment drives.",
        type="functional",
        priority="high",
        created_at=datetime.now(timezone.utc)
    )
    db_session.add(req)
    db_session.flush()

    arch = Architecture(
        id=uuid.uuid4(),
        project_id=project.id,
        architecture_style="Modular Monolith",
        architecture_pattern="Clean Architecture",
        components=[],
        services=[],
        frontend={},
        backend={},
        database={},
        external_integrations=[],
        technology_recommendations={},
        security_considerations=[],
        scalability_considerations=[],
        data_flow=[],
        architecture_summary="Atlas Architecture Summary",
        created_at=datetime.now(timezone.utc),
        updated_at=datetime.now(timezone.utc)
    )
    db_session.add(arch)
    db_session.flush()

    schema = DatabaseSchema(
        id=uuid.uuid4(),
        project_id=project.id,
        database_type="PostgreSQL",
        tables=[],
        relationships=[],
        indexes=[],
        constraints=[],
        normalization_notes=[],
        schema_summary="Nova Schema Summary",
        created_at=datetime.now(timezone.utc),
        updated_at=datetime.now(timezone.utc)
    )
    db_session.add(schema)
    db_session.commit()

    with pytest.raises(HTTPException) as exc_info:
        execute_sentinel_for_project(project.id, db_session)
    assert exc_info.value.status_code == 400
    assert "Flux API specification must exist" in exc_info.value.detail


# ---------------------------------------------------------------------------
# Helper fixture for complete project with Ada, Atlas, Nova, and Flux
# ---------------------------------------------------------------------------

@pytest.fixture
def populated_project(db_session):
    """Creates a project with all preceding artifacts (Ada, Atlas, Nova, Flux)."""
    project = Project(
        id=uuid.uuid4(),
        name="Automated Placement Portal",
        description="End-to-end college placement and student eligibility tracking system.",
        target_users="Students, TPO Officers, Recruiters",
        created_at=datetime.now(timezone.utc)
    )
    db_session.add(project)
    db_session.flush()

    req = Requirement(
        id=uuid.uuid4(),
        project_id=project.id,
        text="The system shall verify student academic eligibility before drive registration.",
        type="functional",
        priority="high",
        created_at=datetime.now(timezone.utc)
    )
    db_session.add(req)
    db_session.flush()

    arch = Architecture(
        id=uuid.uuid4(),
        project_id=project.id,
        architecture_style="Modular Monolith",
        architecture_pattern="Clean Architecture",
        components=[{"name": "AuthService", "description": "Token security"}],
        services=[{"name": "PlacementCore", "type": "backend"}],
        frontend={"framework": "React"},
        backend={"language": "Python", "framework": "FastAPI"},
        database={"dialect": "PostgreSQL"},
        external_integrations=[],
        technology_recommendations={},
        security_considerations=["JWT Auth", "TLS 1.3"],
        scalability_considerations=[],
        data_flow=[],
        architecture_summary="Atlas Architecture Summary",
        created_at=datetime.now(timezone.utc),
        updated_at=datetime.now(timezone.utc)
    )
    db_session.add(arch)
    db_session.flush()

    schema = DatabaseSchema(
        id=uuid.uuid4(),
        project_id=project.id,
        database_type="PostgreSQL",
        tables=[{"name": "students", "columns": [{"name": "id", "type": "UUID"}]}],
        relationships=[],
        indexes=[],
        constraints=[],
        normalization_notes=["3NF normalized"],
        schema_summary="Nova Schema Summary",
        created_at=datetime.now(timezone.utc),
        updated_at=datetime.now(timezone.utc)
    )
    db_session.add(schema)
    db_session.flush()

    api_spec = ApiSpecification(
        id=uuid.uuid4(),
        project_id=project.id,
        api_style="REST",
        base_path="/api",
        version="v1",
        authentication={"type": "Bearer Token"},
        authorization={"model": "RBAC"},
        endpoints=[{"method": "GET", "path": "/api/v1/students", "summary": "List students"}],
        request_schemas=[],
        response_schemas=[],
        error_responses=[],
        security_considerations=["Rate limiting", "Input validation"],
        api_summary="Flux API Spec Summary",
        created_at=datetime.now(timezone.utc),
        updated_at=datetime.now(timezone.utc)
    )
    db_session.add(api_spec)
    db_session.commit()

    return project


# ---------------------------------------------------------------------------
# 13-18: Service, Persistence, Upsert & Activity Tests
# ---------------------------------------------------------------------------

def test_execute_sentinel_service_success(db_session, populated_project, monkeypatch):
    """13. Test execute_sentinel_for_project executes SentinelAgent and returns success."""
    mock_agent = MagicMock()
    mock_agent.name = "sentinel"
    mock_agent.client.model_name = "gemini-3.6-flash"
    mock_agent.run.return_value = AgentResult(
        success=True,
        agent="sentinel",
        source="real_llm",
        model="gemini-3.6-flash",
        output=VALID_SENTINEL_OUTPUT,
        error=None,
        duration_ms=450.0
    )

    from app.agents.registry import agent_registry
    monkeypatch.setattr(agent_registry, "get", lambda name: mock_agent)

    result = execute_sentinel_for_project(populated_project.id, db_session)
    assert result.success is True
    assert result.agent == "sentinel"
    assert result.source == "real_llm"
    assert result.model == "gemini-3.6-flash"
    assert result.output["security_score"] == 85.5
    assert result.output["risk_level"] == "low"


def test_execute_sentinel_persistence(db_session, populated_project, monkeypatch):
    """14. Test that execute_sentinel_for_project correctly persists SecurityAudit in database."""
    mock_agent = MagicMock()
    mock_agent.name = "sentinel"
    mock_agent.client.model_name = "gemini-3.6-flash"
    mock_agent.run.return_value = AgentResult(
        success=True,
        agent="sentinel",
        source="real_llm",
        model="gemini-3.6-flash",
        output=VALID_SENTINEL_OUTPUT,
        error=None,
        duration_ms=400.0
    )

    from app.agents.registry import agent_registry
    monkeypatch.setattr(agent_registry, "get", lambda name: mock_agent)

    execute_sentinel_for_project(populated_project.id, db_session)

    audit = db_session.query(SecurityAudit).filter(SecurityAudit.project_id == populated_project.id).first()
    assert audit is not None
    assert audit.security_score == 85.5
    assert audit.risk_level == "low"
    assert len(audit.threat_model) == 2
    assert audit.authentication_review["mechanism"].startswith("JWT")
    assert len(audit.api_security_findings) == 1
    assert len(audit.database_security_findings) == 1
    assert len(audit.data_protection_findings) == 1
    assert len(audit.recommendations) == 2
    assert audit.security_summary == VALID_SENTINEL_OUTPUT["security_summary"]
    # Check relationship
    assert audit.project.id == populated_project.id
    assert populated_project.security_audit.id == audit.id


def test_execute_sentinel_atomic_upsert(db_session, populated_project, monkeypatch):
    """15. Test that repeated Sentinel execution updates existing SecurityAudit row in place."""
    mock_agent = MagicMock()
    mock_agent.name = "sentinel"
    mock_agent.client.model_name = "gemini-3.6-flash"
    mock_agent.run.return_value = AgentResult(
        success=True,
        agent="sentinel",
        source="real_llm",
        model="gemini-3.6-flash",
        output=VALID_SENTINEL_OUTPUT,
        error=None,
        duration_ms=400.0
    )

    from app.agents.registry import agent_registry
    monkeypatch.setattr(agent_registry, "get", lambda name: mock_agent)

    # First run
    execute_sentinel_for_project(populated_project.id, db_session)
    audit_1 = db_session.query(SecurityAudit).filter(SecurityAudit.project_id == populated_project.id).first()
    first_id = audit_1.id
    assert audit_1.security_score == 85.5

    # Second run with modified score and findings
    updated_output = {
        **VALID_SENTINEL_OUTPUT,
        "security_score": 92.0,
        "risk_level": "low",
        "security_summary": "Updated enterprise defensive posture analysis."
    }
    mock_agent.run.return_value = AgentResult(
        success=True,
        agent="sentinel",
        source="real_llm",
        model="gemini-3.6-flash",
        output=updated_output,
        error=None,
        duration_ms=350.0
    )

    execute_sentinel_for_project(populated_project.id, db_session)
    audit_2 = db_session.query(SecurityAudit).filter(SecurityAudit.project_id == populated_project.id).first()

    assert audit_2.id == first_id
    assert audit_2.security_score == 92.0
    assert audit_2.security_summary == "Updated enterprise defensive posture analysis."


def test_execute_sentinel_repeated_execution_remains_one_row(db_session, populated_project, monkeypatch):
    """16. Test that executing Sentinel multiple times maintains exactly one SecurityAudit row per project."""
    mock_agent = MagicMock()
    mock_agent.name = "sentinel"
    mock_agent.client.model_name = "gemini-3.6-flash"
    mock_agent.run.return_value = AgentResult(
        success=True,
        agent="sentinel",
        source="real_llm",
        model="gemini-3.6-flash",
        output=VALID_SENTINEL_OUTPUT,
        error=None,
        duration_ms=400.0
    )

    from app.agents.registry import agent_registry
    monkeypatch.setattr(agent_registry, "get", lambda name: mock_agent)

    execute_sentinel_for_project(populated_project.id, db_session)
    execute_sentinel_for_project(populated_project.id, db_session)
    execute_sentinel_for_project(populated_project.id, db_session)

    count = db_session.query(SecurityAudit).filter(SecurityAudit.project_id == populated_project.id).count()
    assert count == 1


def test_execute_sentinel_agent_activity_completed(db_session, populated_project, monkeypatch):
    """17. Test that successful Sentinel execution creates and completes an AgentActivity log."""
    mock_agent = MagicMock()
    mock_agent.name = "sentinel"
    mock_agent.client.model_name = "gemini-3.6-flash"
    mock_agent.run.return_value = AgentResult(
        success=True,
        agent="sentinel",
        source="real_llm",
        model="gemini-3.6-flash",
        output=VALID_SENTINEL_OUTPUT,
        error=None,
        duration_ms=420.0
    )

    from app.agents.registry import agent_registry
    monkeypatch.setattr(agent_registry, "get", lambda name: mock_agent)

    execute_sentinel_for_project(populated_project.id, db_session)

    activity = (
        db_session.query(AgentActivity)
        .filter(AgentActivity.project_id == populated_project.id, AgentActivity.agent_name == "sentinel")
        .first()
    )
    assert activity is not None
    assert activity.status == "completed"
    assert activity.task == "security_review"
    assert activity.source == "real_llm"
    assert activity.duration_ms is not None
    assert activity.output_data is not None


def test_execute_sentinel_agent_activity_failed(db_session, populated_project, monkeypatch):
    """18. Test that failed Sentinel execution records status='failed' and rolls back cleanly."""
    mock_agent = MagicMock()
    mock_agent.name = "sentinel"
    mock_agent.client.model_name = "gemini-3.6-flash"
    mock_agent.run.return_value = AgentResult(
        success=False,
        agent="sentinel",
        source="real_llm",
        model="gemini-3.6-flash",
        output=None,
        error="LLM JSON schema parsing failure",
        duration_ms=250.0
    )

    from app.agents.registry import agent_registry
    monkeypatch.setattr(agent_registry, "get", lambda name: mock_agent)

    proj_id = populated_project.id
    result = execute_sentinel_for_project(proj_id, db_session)
    assert result.success is False

    activity = (
        db_session.query(AgentActivity)
        .filter(AgentActivity.project_id == proj_id, AgentActivity.agent_name == "sentinel")
        .first()
    )
    assert activity is not None
    assert activity.status == "failed"
    assert "LLM JSON schema parsing failure" in activity.error

    # Ensure no SecurityAudit row was committed
    audit = db_session.query(SecurityAudit).filter(SecurityAudit.project_id == proj_id).first()
    assert audit is None


# ---------------------------------------------------------------------------
# 19-20: API Endpoint Integration Tests
# ---------------------------------------------------------------------------

def test_run_sentinel_post_endpoint(client, monkeypatch):
    """19. Test POST /api/agents/run with agent='sentinel' executes and returns AgentResult."""
    p_res = client.post(
        "/api/projects",
        json={"name": "Sentinel API Test", "description": "Testing Sentinel execution endpoint."}
    )
    project_id = p_res.json()["id"]

    mock_result = AgentResult(
        success=True,
        agent="sentinel",
        source="real_llm",
        model="gemini-3.6-flash",
        output=VALID_SENTINEL_OUTPUT,
        error=None,
        duration_ms=380.0
    )

    import app.routers.agents as agents_router_module
    monkeypatch.setattr(
        agents_router_module,
        "execute_sentinel_for_project",
        lambda project_id, db: mock_result
    )

    response = client.post(
        "/api/agents/run",
        json={"project_id": project_id, "agent": "sentinel"}
    )
    assert response.status_code == 200
    data = response.json()
    assert data["success"] is True
    assert data["agent"] == "sentinel"
    assert data["output"]["security_score"] == 85.5


def test_get_security_audit_endpoint(client, monkeypatch, db_session):
    """20. Test GET /api/projects/{project_id}/security-audit returns 200 with persisted audit or 404."""
    # 1. Project without audit returns 404
    p_res = client.post(
        "/api/projects",
        json={"name": "Audit GET Project", "description": "Testing GET security-audit endpoint."}
    )
    project_id = p_res.json()["id"]

    response = client.get(f"/api/projects/{project_id}/security-audit")
    assert response.status_code == 404
    assert "No security audit found" in response.json()["detail"]

    # 2. Add SecurityAudit record directly
    audit = SecurityAudit(
        id=uuid.uuid4(),
        project_id=uuid.UUID(project_id),
        security_score=88.0,
        risk_level="low",
        threat_model=VALID_SENTINEL_OUTPUT["threat_model"],
        authentication_review=VALID_SENTINEL_OUTPUT["authentication_review"],
        authorization_review=VALID_SENTINEL_OUTPUT["authorization_review"],
        api_security_findings=VALID_SENTINEL_OUTPUT["api_security_findings"],
        database_security_findings=VALID_SENTINEL_OUTPUT["database_security_findings"],
        data_protection_findings=VALID_SENTINEL_OUTPUT["data_protection_findings"],
        vulnerabilities=VALID_SENTINEL_OUTPUT["vulnerabilities"],
        recommendations=VALID_SENTINEL_OUTPUT["recommendations"],
        compliance_considerations=VALID_SENTINEL_OUTPUT["compliance_considerations"],
        security_summary="Direct audit record summary.",
        created_at=datetime.now(timezone.utc),
        updated_at=datetime.now(timezone.utc)
    )
    db_session.add(audit)
    db_session.commit()

    get_res = client.get(f"/api/projects/{project_id}/security-audit")
    assert get_res.status_code == 200
    data = get_res.json()
    assert data["security_score"] == 88.0
    assert data["risk_level"] == "low"
    assert len(data["threat_model"]) == 2
    assert data["security_summary"] == "Direct audit record summary."
