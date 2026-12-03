"""
Explainable Defect Remediation Engine for IntelliDevX.
Analyzes cross-artifact validation records and produces actionable,
advisory remediation suggestions with clear root-cause explanations,
impact assessments, and target agent mappings.

NOTE: All remediations are advisory. The system does not mutate artifacts
without explicit user confirmation.
"""

import hashlib
import logging
from typing import Any, Dict, List, Optional
from uuid import UUID

from sqlalchemy.orm import Session
from sqlalchemy import select

from app.models.requirement import Requirement
from app.models.traceability import CrossArtifactValidationRecord
from app.schemas.traceability import DefectRemediationResponse, RemediationListResponse
from app.services.validation_engine import validation_engine

logger = logging.getLogger(__name__)


class RemediationService:
    """
    Generates explainable, advisory remediation recommendations
    from persisted cross-artifact validation records.
    """

    def get_remediations(self, db: Session, project_id: UUID) -> RemediationListResponse:
        """
        Retrieves or evaluates validation records and synthesizes
        structured advisory defect remediations for any warning, error, or orphan.
        """
        # Fetch existing validation records
        val_summary = validation_engine.get_validation(db, project_id)
        records = val_summary.get("records", [])

        if not records:
            # If no records exist, run validation first
            val_summary = validation_engine.run_validation(db, project_id)
            records = val_summary.get("records", [])

        # Fetch requirements to resolve names/titles
        reqs = db.execute(
            select(Requirement).where(Requirement.project_id == project_id)
        ).scalars().all()
        req_map: Dict[str, str] = {str(r.id): r.text for r in reqs}

        remediations: List[DefectRemediationResponse] = []

        for rec in records:
            if rec.status == "VALID":
                continue

            rule_id = rec.rule_id
            status = rec.status
            source_id = rec.source_artifact_id
            source_name = req_map.get(source_id, source_id)

            # Generate stable deterministic ID
            rem_id_seed = f"{project_id}:{rule_id}:{source_id}:{status}"
            rem_id = "REM-" + hashlib.md5(rem_id_seed.encode("utf-8")).hexdigest()[:8].upper()

            if rule_id == "VAL-REQ-TEST-001":
                remediations.append(DefectRemediationResponse(
                    id=rem_id,
                    rule_id=rule_id,
                    status=status,
                    severity="HIGH",
                    source_artifact_type="requirement",
                    source_artifact_id=source_id,
                    source_artifact_name=source_name[:60] + "..." if len(source_name) > 60 else source_name,
                    issue_summary=f"Missing test coverage for requirement: '{source_name[:50]}...'",
                    root_cause_explanation=(
                        "Requirement has no verifying test case in the test suite. "
                        "Without acceptance test cases, compliance cannot be automatically validated "
                        "or guarded against regressions."
                    ),
                    suggested_action="Run QA Agent to synthesize automated test assertions and verification procedures.",
                    target_agent="qa",
                    action_type="GENERATE_TESTS",
                    action_payload={"requirement_id": source_id, "agent": "qa", "project_id": str(project_id)}
                ))

            elif rule_id == "VAL-REQ-API-001":
                remediations.append(DefectRemediationResponse(
                    id=rem_id,
                    rule_id=rule_id,
                    status=status,
                    severity="MEDIUM",
                    source_artifact_type="requirement",
                    source_artifact_id=source_id,
                    source_artifact_name=source_name[:60] + "..." if len(source_name) > 60 else source_name,
                    issue_summary=f"Missing API endpoint for functional action: '{source_name[:50]}...'",
                    root_cause_explanation=(
                        "Requirement specifies an interactive user action (e.g. order, submit, cancel, book), "
                        "but no matching RESTful API endpoint exists in the API specification."
                    ),
                    suggested_action="Run Flux Agent to design an appropriate REST endpoint and request/response schema.",
                    target_agent="flux",
                    action_type="CREATE_ENDPOINT",
                    action_payload={"requirement_id": source_id, "agent": "flux", "project_id": str(project_id)}
                ))

            elif rule_id == "VAL-REQ-DB-001":
                remediations.append(DefectRemediationResponse(
                    id=rem_id,
                    rule_id=rule_id,
                    status=status,
                    severity="MEDIUM",
                    source_artifact_type="requirement",
                    source_artifact_id=source_id,
                    source_artifact_name=source_name[:60] + "..." if len(source_name) > 60 else source_name,
                    issue_summary=f"Missing database table for data entity in requirement: '{source_name[:50]}...'",
                    root_cause_explanation=(
                        "Requirement describes data storage or record keeping, but no relational table "
                        "in the database schema models this entity."
                    ),
                    suggested_action="Run Nova Agent to design a relational schema and table with appropriate columns and primary keys.",
                    target_agent="nova",
                    action_type="ADD_TABLE",
                    action_payload={"requirement_id": source_id, "agent": "nova", "project_id": str(project_id)}
                ))

            elif rule_id == "VAL-REQ-SEC-001":
                remediations.append(DefectRemediationResponse(
                    id=rem_id,
                    rule_id=rule_id,
                    status=status,
                    severity="HIGH",
                    source_artifact_type="requirement",
                    source_artifact_id=source_id,
                    source_artifact_name=source_name[:60] + "..." if len(source_name) > 60 else source_name,
                    issue_summary=f"Unmitigated security risk for sensitive requirement: '{source_name[:50]}...'",
                    root_cause_explanation=(
                        "Requirement involves sensitive operations (authentication, financial transactions, or personal data) "
                        "without documented STRIDE threat mitigations in the security audit."
                    ),
                    suggested_action="Run Sentinel Agent to perform a security audit and define encryption/access controls.",
                    target_agent="sentinel",
                    action_type="MITIGATE_SECURITY",
                    action_payload={"requirement_id": source_id, "agent": "sentinel", "project_id": str(project_id)}
                ))

            elif rule_id == "VAL-DB-API-001":
                remediations.append(DefectRemediationResponse(
                    id=rem_id,
                    rule_id=rule_id,
                    status=status,
                    severity="LOW",
                    source_artifact_type=rec.source_artifact_type,
                    source_artifact_id=source_id,
                    source_artifact_name=source_id,
                    issue_summary=f"Mutating endpoint without persistent table: '{source_id}'",
                    root_cause_explanation=(
                        "API endpoint performs mutating operations (POST, PUT, DELETE) but cannot be mapped "
                        "to any persistent relational table in the database schema."
                    ),
                    suggested_action="Verify if the endpoint interacts with an existing table or run Nova to model a new table.",
                    target_agent="nova",
                    action_type="ADD_TABLE",
                    action_payload={"endpoint": source_id, "agent": "nova", "project_id": str(project_id)}
                ))

            elif rule_id == "VAL-ORPHAN-REQ-001":
                remediations.append(DefectRemediationResponse(
                    id=rem_id,
                    rule_id=rule_id,
                    status=status,
                    severity="HIGH",
                    source_artifact_type="requirement",
                    source_artifact_id=source_id,
                    source_artifact_name=source_name[:60] + "..." if len(source_name) > 60 else source_name,
                    issue_summary=f"Orphaned requirement has no downstream artifacts: '{source_name[:50]}...'",
                    root_cause_explanation=(
                        "Requirement is completely disconnected from all downstream architecture, database, "
                        "API, security, and test artifacts. It has 0% implementation coverage."
                    ),
                    suggested_action="Run full 8-agent SDLC pipeline or review requirement clarity to propagate it downstream.",
                    target_agent="ada",
                    action_type="REVIEW_REQUIREMENT",
                    action_payload={"requirement_id": source_id, "agent": "ada", "project_id": str(project_id)}
                ))

            else:
                remediations.append(DefectRemediationResponse(
                    id=rem_id,
                    rule_id=rule_id,
                    status=status,
                    severity="MEDIUM",
                    source_artifact_type=rec.source_artifact_type,
                    source_artifact_id=source_id,
                    source_artifact_name=source_name[:60] + "..." if len(source_name) > 60 else source_name,
                    issue_summary=rec.reason,
                    root_cause_explanation=rec.evidence or rec.reason,
                    suggested_action="Review artifact relationships and re-run validation.",
                    target_agent="ada",
                    action_type="REVIEW_REQUIREMENT",
                    action_payload={"source_id": source_id, "project_id": str(project_id)}
                ))

        high_count = sum(1 for r in remediations if r.severity == "HIGH")
        med_count = sum(1 for r in remediations if r.severity == "MEDIUM")
        low_count = sum(1 for r in remediations if r.severity == "LOW")

        return RemediationListResponse(
            project_id=project_id,
            total_defects=len(remediations),
            high_priority_count=high_count,
            medium_priority_count=med_count,
            low_priority_count=low_count,
            remediations=remediations
        )


remediation_service = RemediationService()
