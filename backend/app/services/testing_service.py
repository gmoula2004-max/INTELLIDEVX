import logging
import uuid
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional
from uuid import UUID
from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.ai.gemini_client import gemini_client
from app.models.project import Project
from app.models.requirement import Requirement
from app.models.test_case import TestCase
from app.schemas.test_case import TestCaseItem

logger = logging.getLogger(__name__)


def utc_now() -> datetime:
    return datetime.now(timezone.utc)


def generate_heuristic_test_cases(requirements: List[Requirement]) -> List[Dict[str, Any]]:
    """
    Generate deterministic, domain-specific test cases from requirements
    as a high-fidelity baseline or fallback.
    """
    cases = []
    idx = 1
    func_reqs = [r for r in requirements if r.type == 'functional'] or requirements

    for r in func_reqs:
        req_code = f"FR-{idx:03d}"
        text = r.text

        # 1. Positive / Functional Test Case
        cases.append({
            "test_case_id": f"TC-{len(cases) + 1:03d}",
            "requirement_id": req_code,
            "title": f"Verify {text[:45]}...",
            "scenario": f"Validate that the system successfully executes: {text}",
            "preconditions": "User is authenticated and has appropriate domain role permissions.",
            "steps": [
                "1. Navigate to the relevant module interface.",
                "2. Provide valid, well-formed input parameters matching business criteria.",
                "3. Submit the transaction or request.",
                "4. Verify the database state transition and API response."
            ],
            "test_data": "Valid payload with standard boundaries",
            "expected_result": "System processes transaction successfully and returns HTTP 200/201 with verified state update.",
            "priority": r.priority or "high",
            "test_type": "functional"
        })

        # 2. Negative Test Case
        cases.append({
            "test_case_id": f"TC-{len(cases) + 1:03d}",
            "requirement_id": req_code,
            "title": f"Negative validation for {text[:40]}...",
            "scenario": f"Verify error handling when invalid or unauthorized data is submitted for: {text}",
            "preconditions": "User session is active.",
            "steps": [
                "1. Initiate transaction with malformed, empty, or invalid data payload.",
                "2. Attempt submission to the endpoint.",
                "3. Observe validation feedback and HTTP error status."
            ],
            "test_data": "Malformed parameters, missing required fields, null values",
            "expected_result": "System gracefully rejects submission with HTTP 422/400 and returns descriptive validation errors.",
            "priority": "medium",
            "test_type": "negative"
        })

        # 3. Boundary Test Case
        if idx <= 2:
            cases.append({
                "test_case_id": f"TC-{len(cases) + 1:03d}",
                "requirement_id": req_code,
                "title": f"Boundary limits for {text[:42]}...",
                "scenario": f"Verify minimum, maximum, and off-by-one boundary thresholds for: {text}",
                "preconditions": "User is authenticated and target resource limits are configured.",
                "steps": [
                    "1. Submit payload at exact lower boundary (min length / min numeric value).",
                    "2. Submit payload at exact upper boundary (max length / max allowed value).",
                    "3. Submit payload exceeding upper boundary by 1 unit."
                ],
                "test_data": "Min=0/1, Max=allowed_limit, OverLimit=allowed_limit+1",
                "expected_result": "System accepts exact boundary values cleanly and rejects out-of-range inputs with HTTP 422.",
                "priority": "medium",
                "test_type": "boundary"
            })

        idx += 1
        if len(cases) >= 12:
            break

    # 4. Security / Auth edge case
    cases.append({
        "test_case_id": f"TC-{len(cases) + 1:03d}",
        "requirement_id": "SEC-AUTH-01",
        "title": "Verify Role-Based Access Control and Token Validation",
        "scenario": "Attempt unauthorized access to protected endpoints without a valid JWT Bearer token or with insufficient role.",
        "preconditions": "Request headers lack authorization bearer token or contain an expired/lower-privilege token.",
        "steps": [
            "1. Dispatch request directly to protected resource endpoint.",
            "2. Inspect server response status code and headers."
        ],
        "test_data": "Authorization: Bearer <invalid_or_expired_token>",
        "expected_result": "System strictly denies request with HTTP 401/403 and logs security audit event.",
        "priority": "high",
        "test_type": "security"
    })

    return cases


def generate_and_save_test_cases(db: Session, project_id: UUID) -> List[TestCase]:
    """
    Generate test cases for a project from its functional requirements and persist to PostgreSQL.
    """
    project = db.query(Project).filter(Project.id == project_id).first()
    if not project:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=f"Project {project_id} not found")

    requirements = db.query(Requirement).filter(Requirement.project_id == project_id).all()
    if not requirements:
        return []

    # Attempt real Gemini generation if configured
    generated_data = None
    if gemini_client.is_configured:
        try:
            req_bullets = "\n".join([f"- {r.text} (priority: {r.priority})" for r in requirements[:10]])
            prompt = (
                f"You are a Senior QA Test Engineer. Generate 6 to 10 comprehensive, structured test cases "
                f"for project '{project.name}' based on the following requirements:\n{req_bullets}\n\n"
                f"Return a JSON object with key 'test_cases', where each item has:\n"
                f"- test_case_id (e.g. TC-001)\n"
                f"- requirement_id (e.g. FR-001)\n"
                f"- title (concise)\n"
                f"- scenario (detailed)\n"
                f"- preconditions (string)\n"
                f"- steps (list of strings)\n"
                f"- test_data (string)\n"
                f"- expected_result (string)\n"
                f"- priority ('high', 'medium', or 'low')\n"
                f"- test_type ('functional', 'negative', 'validation', 'boundary', or 'security')"
            )
            raw = gemini_client.generate_structured_json(
                prompt=prompt,
                system_instruction="You are an expert QA Engineer synthesizing formal software test cases.",
                temperature=0.2
            )
            if raw and isinstance(raw, dict) and "test_cases" in raw:
                generated_data = raw["test_cases"]
        except Exception as e:
            logger.warning(f"Gemini test case generation error, using heuristic engine: {e}")

    if not generated_data:
        generated_data = generate_heuristic_test_cases(requirements)
    else:
        # Ensure all 4 required deterministic QA categories are represented
        for item in generated_data:
            if isinstance(item, dict) and str(item.get("test_type", "")).strip().lower() == "validation":
                item["test_type"] = "negative"
        present_types = {
            str(item.get("test_type", "")).strip().lower()
            for item in generated_data
            if isinstance(item, dict)
        }
        required_types = {"functional", "negative", "boundary", "security"}
        missing_types = required_types - present_types
        if missing_types:
            heuristic_cases = generate_heuristic_test_cases(requirements)
            existing_ids = {str(item.get("test_case_id", "")) for item in generated_data if isinstance(item, dict)}
            next_idx = len(generated_data) + 1
            for h_case in heuristic_cases:
                if h_case.get("test_type") in missing_types:
                    while f"TC-{next_idx:03d}" in existing_ids:
                        next_idx += 1
                    supplemented = {**h_case, "test_case_id": f"TC-{next_idx:03d}"}
                    existing_ids.add(supplemented["test_case_id"])
                    generated_data.append(supplemented)
                    missing_types.discard(h_case["test_type"])

    # Clear existing test cases for the project to prevent stale duplicates
    db.query(TestCase).filter(TestCase.project_id == project_id).delete()

    created_cases = []
    now = utc_now()
    for item in generated_data:
        tc = TestCase(
            project_id=project_id,
            test_case_id=str(item.get("test_case_id", f"TC-{len(created_cases)+1:03d}")),
            requirement_id=item.get("requirement_id"),
            title=item.get("title", f"Test Case {len(created_cases)+1}"),
            scenario=str(item.get("scenario", "")),
            preconditions=item.get("preconditions"),
            steps=item.get("steps") if isinstance(item.get("steps"), list) else [str(item.get("steps", ""))],
            test_data=item.get("test_data"),
            expected_result=str(item.get("expected_result", "")),
            priority=str(item.get("priority", "medium")),
            test_type=str(item.get("test_type", "functional")),
            created_at=now
        )
        db.add(tc)
        created_cases.append(tc)

    db.commit()
    for tc in created_cases:
        db.refresh(tc)

    return created_cases


def get_test_cases_for_project(db: Session, project_id: UUID) -> List[TestCase]:
    """Retrieve all test cases for a project."""
    return db.query(TestCase).filter(TestCase.project_id == project_id).order_by(TestCase.test_case_id.asc()).all()
