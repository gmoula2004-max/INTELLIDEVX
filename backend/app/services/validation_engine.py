"""
Cross-Artifact Semantic Validation Engine for IntelliDevX.
Validates consistency, structural integrity, and implementation alignment
across Requirements, Architecture, Database Schemas, APIs, Security Audits,
and Test Cases backed by PostgreSQL.
"""

import logging
import re
from typing import Any, Dict, List, Optional
from uuid import UUID

from sqlalchemy.orm import Session
from sqlalchemy import delete, select

from app.models.project import Project
from app.models.requirement import Requirement
from app.models.architecture import Architecture
from app.models.database_schema import DatabaseSchema
from app.models.api_specification import ApiSpecification
from app.models.security_audit import SecurityAudit
from app.models.test_case import TestCase
from app.models.traceability import CrossArtifactValidationRecord, RequirementTraceLink
from app.services.traceability_service import traceability_service

logger = logging.getLogger(__name__)


class CrossArtifactValidationEngine:
    """
    Evaluates cross-artifact architectural and requirement invariants.
    Detects implementation gaps, untraced features, unmitigated threats, and unmapped entities.
    """

    def run_validation(self, db: Session, project_id: UUID) -> Dict[str, Any]:
        """
        Executes all cross-artifact validation rules, updates database records,
        and returns a complete validation summary.
        """
        project = db.get(Project, project_id)
        if not project:
            raise ValueError(f"Project {project_id} not found.")

        # Ensure traceability matrix is built first
        trace_data = traceability_service.get_traceability(db, project_id)
        if not trace_data["links"]:
            trace_data = traceability_service.build_traceability(db, project_id)

        requirements: List[Requirement] = db.execute(
            select(Requirement).where(Requirement.project_id == project_id)
        ).scalars().all()

        api_spec: Optional[ApiSpecification] = db.execute(
            select(ApiSpecification).where(ApiSpecification.project_id == project_id)
        ).scalar_one_or_none()

        db_schema: Optional[DatabaseSchema] = db.execute(
            select(DatabaseSchema).where(DatabaseSchema.project_id == project_id)
        ).scalar_one_or_none()

        sec_audit: Optional[SecurityAudit] = db.execute(
            select(SecurityAudit).where(SecurityAudit.project_id == project_id)
        ).scalar_one_or_none()

        test_cases: List[TestCase] = db.execute(
            select(TestCase).where(TestCase.project_id == project_id)
        ).scalars().all()

        links: List[RequirementTraceLink] = db.execute(
            select(RequirementTraceLink).where(RequirementTraceLink.project_id == project_id)
        ).scalars().all()

        records_to_create: List[CrossArtifactValidationRecord] = []

        # Index links by source requirement id
        req_links_map: Dict[str, List[RequirementTraceLink]] = {}
        for l in links:
            req_links_map.setdefault(l.source_artifact_id, []).append(l)

        # ---------------------------------------------------------------------
        # Rule 1: VAL-REQ-API-001 (Functional Action -> API Endpoint Alignment)
        # ---------------------------------------------------------------------
        action_keywords = {"browse", "order", "update", "cancel", "submit", "login", "create", "delete", "manage", "apply", "book"}
        for req in requirements:
            req_text_lower = req.text.lower()
            has_action = any(kw in req_text_lower for kw in action_keywords)
            has_api_link = any(l.target_artifact_type == "api_endpoint" for l in req_links_map.get(str(req.id), []))

            if has_action:
                if has_api_link:
                    records_to_create.append(CrossArtifactValidationRecord(
                        project_id=project_id,
                        rule_id="VAL-REQ-API-001",
                        rule_name="Functional Action API Coverage",
                        source_artifact_type="requirement",
                        source_artifact_id=str(req.id),
                        target_artifact_type="api_endpoint",
                        target_artifact_id="API Gateway",
                        status="VALID",
                        reason=f"Functional requirement '{req.text[:60]}...' is successfully exposed via API endpoints.",
                        evidence="API endpoint link verified in traceability matrix."
                    ))
                else:
                    records_to_create.append(CrossArtifactValidationRecord(
                        project_id=project_id,
                        rule_id="VAL-REQ-API-001",
                        rule_name="Functional Action API Coverage",
                        source_artifact_type="requirement",
                        source_artifact_id=str(req.id),
                        target_artifact_type="api_endpoint",
                        target_artifact_id=None,
                        status="WARNING",
                        reason=f"Requirement implies user interaction ('{req.text[:60]}...') but lacks a direct API endpoint mapping.",
                        evidence="No corresponding API endpoint identified above semantic threshold."
                    ))

        # ---------------------------------------------------------------------
        # Rule 2: VAL-REQ-DB-001 (Entity Persistence Coverage)
        # ---------------------------------------------------------------------
        for req in requirements:
            if req.type == "functional":
                has_db_link = any(l.target_artifact_type == "database_table" for l in req_links_map.get(str(req.id), []))
                if has_db_link:
                    records_to_create.append(CrossArtifactValidationRecord(
                        project_id=project_id,
                        rule_id="VAL-REQ-DB-001",
                        rule_name="Data Persistence Integrity",
                        source_artifact_type="requirement",
                        source_artifact_id=str(req.id),
                        target_artifact_type="database_table",
                        target_artifact_id="Database",
                        status="VALID",
                        reason=f"Functional requirement '{req.text[:60]}...' maps to persistent database schema entities.",
                        evidence="Target table found in database schema."
                    ))
                else:
                    records_to_create.append(CrossArtifactValidationRecord(
                        project_id=project_id,
                        rule_id="VAL-REQ-DB-001",
                        rule_name="Data Persistence Integrity",
                        source_artifact_type="requirement",
                        source_artifact_id=str(req.id),
                        target_artifact_type="database_table",
                        target_artifact_id=None,
                        status="WARNING",
                        reason=f"Functional requirement '{req.text[:60]}...' does not trace to a distinct relational table.",
                        evidence="Potentially computed dynamically or managed by an external service."
                    ))

        # ---------------------------------------------------------------------
        # Rule 3: VAL-REQ-TEST-001 (Test Verification Coverage)
        # ---------------------------------------------------------------------
        for req in requirements:
            if req.type == "functional":
                has_test_link = any(l.target_artifact_type == "test_case" for l in req_links_map.get(str(req.id), []))
                if has_test_link:
                    records_to_create.append(CrossArtifactValidationRecord(
                        project_id=project_id,
                        rule_id="VAL-REQ-TEST-001",
                        rule_name="Quality Verification Assurance",
                        source_artifact_type="requirement",
                        source_artifact_id=str(req.id),
                        target_artifact_type="test_case",
                        target_artifact_id="Test Suite",
                        status="VALID",
                        reason=f"Requirement '{req.text[:60]}...' has verified QA test case coverage.",
                        evidence="Test case scenario maps to requirement assertions."
                    ))
                else:
                    records_to_create.append(CrossArtifactValidationRecord(
                        project_id=project_id,
                        rule_id="VAL-REQ-TEST-001",
                        rule_name="Quality Verification Assurance",
                        source_artifact_type="requirement",
                        source_artifact_id=str(req.id),
                        target_artifact_type="test_case",
                        target_artifact_id=None,
                        status="WARNING",
                        reason=f"Functional requirement '{req.text[:60]}...' has no corresponding test case.",
                        evidence="Untested functional requirement."
                    ))

        # ---------------------------------------------------------------------
        # Rule 4: VAL-REQ-SEC-001 (Security Threat & Mitigation Alignment)
        # ---------------------------------------------------------------------
        sec_keywords = {"security", "secure", "password", "token", "auth", "credential", "tls", "aes", "encrypt", "payment", "pay", "sensitive"}
        for req in requirements:
            req_text_lower = req.text.lower()
            is_sec_sensitive = any(sk in req_text_lower for sk in sec_keywords)
            if is_sec_sensitive:
                has_sec_link = any(l.target_artifact_type == "security_threat" for l in req_links_map.get(str(req.id), []))
                if has_sec_link:
                    records_to_create.append(CrossArtifactValidationRecord(
                        project_id=project_id,
                        rule_id="VAL-REQ-SEC-001",
                        rule_name="Security Threat Mitigation Coverage",
                        source_artifact_type="requirement",
                        source_artifact_id=str(req.id),
                        target_artifact_type="security_threat",
                        target_artifact_id="Sentinel Threat Model",
                        status="VALID",
                        reason=f"Security-sensitive requirement '{req.text[:60]}...' has explicit threat mitigations.",
                        evidence="Mapped to Sentinel security control."
                    ))
                else:
                    records_to_create.append(CrossArtifactValidationRecord(
                        project_id=project_id,
                        rule_id="VAL-REQ-SEC-001",
                        rule_name="Security Threat Mitigation Coverage",
                        source_artifact_type="requirement",
                        source_artifact_id=str(req.id),
                        target_artifact_type="security_threat",
                        target_artifact_id=None,
                        status="WARNING",
                        reason=f"Security-sensitive requirement '{req.text[:60]}...' is not addressed in Sentinel threat model.",
                        evidence="Missing threat mitigation analysis."
                    ))

        # ---------------------------------------------------------------------
        # Rule 5: VAL-DB-API-001 (Mutating API -> Database Table Correspondence)
        # ---------------------------------------------------------------------
        if api_spec and api_spec.endpoints and db_schema and db_schema.tables:
            table_names = {t.get("name", "").lower() for t in db_schema.tables}
            for ep in api_spec.endpoints:
                method = ep.get("method", "GET")
                if method in {"POST", "PUT", "PATCH", "DELETE"}:
                    path = ep.get("path", "")
                    path_tokens = set(re.findall(r'[a-zA-Z]{3,}', path.lower()))
                    # Exclude common routing tokens
                    path_entities = path_tokens - {"api", "auth", "status", "export", "login"}
                    matches_table = any(pe in t or t in pe for pe in path_entities for t in table_names)

                    if matches_table:
                        records_to_create.append(CrossArtifactValidationRecord(
                            project_id=project_id,
                            rule_id="VAL-DB-API-001",
                            rule_name="Mutating API Persistence Validation",
                            source_artifact_type="api_endpoint",
                            source_artifact_id=f"{method} {path}",
                            target_artifact_type="database_table",
                            target_artifact_id="Matching Table",
                            status="VALID",
                            reason=f"Mutating endpoint '{method} {path}' is backed by a corresponding database table.",
                            evidence="Relational entity available for transaction persistence."
                        ))
                    elif path_entities:
                        records_to_create.append(CrossArtifactValidationRecord(
                            project_id=project_id,
                            rule_id="VAL-DB-API-001",
                            rule_name="Mutating API Persistence Validation",
                            source_artifact_type="api_endpoint",
                            source_artifact_id=f"{method} {path}",
                            target_artifact_type="database_table",
                            target_artifact_id=None,
                            status="WARNING",
                            reason=f"Mutating endpoint '{method} {path}' has no obvious persistent relational table.",
                            evidence=f"Checked candidate entities {path_entities} against tables {table_names}."
                        ))

        # ---------------------------------------------------------------------
        # Rule 6: VAL-ORPHAN-REQ-001 (Orphan Requirement Detection)
        # ---------------------------------------------------------------------
        for req in requirements:
            if str(req.id) not in req_links_map:
                records_to_create.append(CrossArtifactValidationRecord(
                    project_id=project_id,
                    rule_id="VAL-ORPHAN-REQ-001",
                    rule_name="Orphan Requirement Detection",
                    source_artifact_type="requirement",
                    source_artifact_id=str(req.id),
                    target_artifact_type=None,
                    target_artifact_id=None,
                    status="ORPHAN",
                    reason=f"Requirement '{req.text[:60]}...' is completely orphaned; zero implementation artifacts trace to it.",
                    evidence="No links in requirement_trace_links."
                ))

        # Persist validation records to PostgreSQL
        db.execute(
            delete(CrossArtifactValidationRecord).where(CrossArtifactValidationRecord.project_id == project_id)
        )
        db.flush()

        for rec in records_to_create:
            db.add(rec)
        db.commit()

        valid_count = sum(1 for r in records_to_create if r.status == "VALID")
        warning_count = sum(1 for r in records_to_create if r.status == "WARNING")
        error_count = sum(1 for r in records_to_create if r.status == "ERROR")
        orphan_count = sum(1 for r in records_to_create if r.status == "ORPHAN")

        return {
            "project_id": project_id,
            "total_rules_evaluated": len(records_to_create),
            "valid_count": valid_count,
            "warning_count": warning_count,
            "error_count": error_count,
            "orphan_count": orphan_count,
            "records": records_to_create
        }

    def get_validation(self, db: Session, project_id: UUID) -> Dict[str, Any]:
        """
        Retrieves existing validation records from PostgreSQL.
        """
        records: List[CrossArtifactValidationRecord] = db.execute(
            select(CrossArtifactValidationRecord).where(
                CrossArtifactValidationRecord.project_id == project_id
            ).order_by(CrossArtifactValidationRecord.created_at)
        ).scalars().all()

        valid_count = sum(1 for r in records if r.status == "VALID")
        warning_count = sum(1 for r in records if r.status == "WARNING")
        error_count = sum(1 for r in records if r.status == "ERROR")
        orphan_count = sum(1 for r in records if r.status == "ORPHAN")

        return {
            "project_id": project_id,
            "total_rules_evaluated": len(records),
            "valid_count": valid_count,
            "warning_count": warning_count,
            "error_count": error_count,
            "orphan_count": orphan_count,
            "records": records
        }


validation_engine = CrossArtifactValidationEngine()
