"""
Authoritative Traceability Matrix Service for IntelliDevX.
Computes, persists, and queries bidirectional trace links between Requirements
and downstream SDLC artifacts (Architecture, Database Schemas, APIs, Security Controls,
Test Cases, Project Tasks, SRS Sections) backed by PostgreSQL and SemanticService.
"""

import logging
import re
from typing import Any, Dict, List, Optional, Set, Tuple
from uuid import UUID

from sqlalchemy.orm import Session
from sqlalchemy import delete, select, func

from app.models.project import Project
from app.models.requirement import Requirement
from app.models.architecture import Architecture
from app.models.database_schema import DatabaseSchema
from app.models.api_specification import ApiSpecification
from app.models.security_audit import SecurityAudit
from app.models.test_case import TestCase
from app.models.project_plan import ProjectPlan
from app.models.srs_document import SrsDocument
from app.models.traceability import RequirementTraceLink
from app.ai.semantic_service import semantic_service
from app.ai.nlp_preprocessor import CORE_STOP_WORDS, singularize

logger = logging.getLogger(__name__)


class TraceabilityService:
    """
    Database-authoritative Requirement Traceability Matrix (RTM) engine.
    Uses SemanticService for semantic matching and persists validated links in PostgreSQL.
    """

    def build_traceability(self, db: Session, project_id: UUID) -> Dict[str, Any]:
        """
        Builds and persists the complete Requirement Traceability Matrix for a project.
        Compares all requirements against all available downstream artifacts.
        """
        # 1. Fetch project and all associated artifacts
        project = db.get(Project, project_id)
        if not project:
            raise ValueError(f"Project {project_id} not found.")

        requirements: List[Requirement] = db.execute(
            select(Requirement).where(Requirement.project_id == project_id)
        ).scalars().all()

        arch: Optional[Architecture] = db.execute(
            select(Architecture).where(Architecture.project_id == project_id)
        ).scalar_one_or_none()

        db_schema: Optional[DatabaseSchema] = db.execute(
            select(DatabaseSchema).where(DatabaseSchema.project_id == project_id)
        ).scalar_one_or_none()

        api_spec: Optional[ApiSpecification] = db.execute(
            select(ApiSpecification).where(ApiSpecification.project_id == project_id)
        ).scalar_one_or_none()

        sec_audit: Optional[SecurityAudit] = db.execute(
            select(SecurityAudit).where(SecurityAudit.project_id == project_id)
        ).scalar_one_or_none()

        test_cases: List[TestCase] = db.execute(
            select(TestCase).where(TestCase.project_id == project_id)
        ).scalars().all()

        plan: Optional[ProjectPlan] = db.execute(
            select(ProjectPlan).where(ProjectPlan.project_id == project_id)
        ).scalar_one_or_none()

        srs: Optional[SrsDocument] = db.execute(
            select(SrsDocument).where(SrsDocument.project_id == project_id)
        ).scalar_one_or_none()

        # 2. Extract structured target candidate pools
        arch_candidates = self._extract_arch_candidates(arch)
        table_candidates = self._extract_table_candidates(db_schema)
        api_candidates = self._extract_api_candidates(api_spec)
        sec_candidates = self._extract_sec_candidates(sec_audit)
        tc_candidates = self._extract_test_candidates(test_cases)
        task_candidates = self._extract_task_candidates(plan)
        srs_candidates = self._extract_srs_candidates(srs)

        # 3. Match each requirement against candidate pools
        trace_links_to_create: List[RequirementTraceLink] = []
        mapped_req_ids: Set[str] = set()
        matched_target_ids: Set[Tuple[str, str]] = set()  # (target_type, target_id)

        for req_idx, req in enumerate(requirements, start=1):
            req_id_str = str(req.id)
            req_code = f"FR-{req_idx:03d}" if req.type == "functional" else (f"NFR-{req_idx:03d}" if req.type == "non_functional" else f"US-{req_idx:03d}")
            req_text = req.text
            has_link = False

            # A. Architecture Matching (relationship: implements)
            arch_matches = self._find_matches(
                query=req_text,
                candidates=arch_candidates,
                target_type="architecture_component",
                relationship_type="implements"
            )
            for m in arch_matches:
                trace_links_to_create.append(self._create_link_model(project_id, req_id_str, req_code, m))
                matched_target_ids.add(("architecture_component", m["target_id"]))
                has_link = True

            # B. Database Table Matching (relationship: persists)
            table_matches = self._find_matches(
                query=req_text,
                candidates=table_candidates,
                target_type="database_table",
                relationship_type="persists"
            )
            for m in table_matches:
                trace_links_to_create.append(self._create_link_model(project_id, req_id_str, req_code, m))
                matched_target_ids.add(("database_table", m["target_id"]))
                has_link = True

            # C. API Endpoint Matching (relationship: exposes)
            api_matches = self._find_matches(
                query=req_text,
                candidates=api_candidates,
                target_type="api_endpoint",
                relationship_type="exposes"
            )
            for m in api_matches:
                trace_links_to_create.append(self._create_link_model(project_id, req_id_str, req_code, m))
                matched_target_ids.add(("api_endpoint", m["target_id"]))
                has_link = True

            # D. Security Threat/Control Matching (relationship: secures)
            sec_matches = self._find_matches(
                query=req_text,
                candidates=sec_candidates,
                target_type="security_threat",
                relationship_type="secures"
            )
            for m in sec_matches:
                trace_links_to_create.append(self._create_link_model(project_id, req_id_str, req_code, m))
                matched_target_ids.add(("security_threat", m["target_id"]))
                has_link = True

            # E. Test Case Matching (relationship: verifies)
            tc_matches = self._find_matches(
                query=req_text,
                candidates=tc_candidates,
                target_type="test_case",
                relationship_type="verifies"
            )
            for m in tc_matches:
                trace_links_to_create.append(self._create_link_model(project_id, req_id_str, req_code, m))
                matched_target_ids.add(("test_case", m["target_id"]))
                has_link = True

            # F. Project Task Matching (relationship: schedules)
            task_matches = self._find_matches(
                query=req_text,
                candidates=task_candidates,
                target_type="project_task",
                relationship_type="schedules"
            )
            for m in task_matches:
                trace_links_to_create.append(self._create_link_model(project_id, req_id_str, req_code, m))
                matched_target_ids.add(("project_task", m["target_id"]))
                has_link = True

            # G. SRS Section Matching (relationship: documents)
            srs_matches = self._find_matches(
                query=req_text,
                candidates=srs_candidates,
                target_type="srs_section",
                relationship_type="documents"
            )
            for m in srs_matches:
                trace_links_to_create.append(self._create_link_model(project_id, req_id_str, req_code, m))
                matched_target_ids.add(("srs_section", m["target_id"]))
                has_link = True

            if has_link:
                mapped_req_ids.add(req_id_str)

        # 4. Detect Orphaned Artifacts
        orphan_reqs: List[Dict[str, Any]] = []
        for req in requirements:
            if str(req.id) not in mapped_req_ids:
                orphan_reqs.append({
                    "id": str(req.id),
                    "text": req.text,
                    "type": req.type,
                    "priority": req.priority,
                    "reason": "No downstream implementation artifact (Architecture, DB, API, Test) matched."
                })

        orphan_apis: List[Dict[str, Any]] = [
            cand for cand in api_candidates
            if ("api_endpoint", cand["id"]) not in matched_target_ids
        ]

        orphan_tables: List[Dict[str, Any]] = [
            cand for cand in table_candidates
            if ("database_table", cand["id"]) not in matched_target_ids
        ]

        orphan_tcs: List[Dict[str, Any]] = [
            cand for cand in tc_candidates
            if ("test_case", cand["id"]) not in matched_target_ids
        ]

        # 5. Persist Links to PostgreSQL (Atomic replace per project)
        db.execute(delete(RequirementTraceLink).where(RequirementTraceLink.project_id == project_id))
        db.flush()

        for link in trace_links_to_create:
            db.add(link)
        db.commit()

        # 6. Calculate True Database-Backed Metrics
        total_reqs = len(requirements)
        mapped_reqs = len(mapped_req_ids)
        orphan_req_count = total_reqs - mapped_reqs
        coverage = round((mapped_reqs / total_reqs * 100.0), 1) if total_reqs > 0 else 0.0

        status_counts = {
            "VALID": sum(1 for l in trace_links_to_create if l.validation_status == "VALID"),
            "WARNING": sum(1 for l in trace_links_to_create if l.validation_status == "WARNING"),
            "ERROR": sum(1 for l in trace_links_to_create if l.validation_status == "ERROR"),
            "ORPHAN": orphan_req_count
        }

        artifact_counts = {
            "architecture": sum(1 for l in trace_links_to_create if l.target_artifact_type == "architecture_component"),
            "database": sum(1 for l in trace_links_to_create if l.target_artifact_type == "database_table"),
            "api": sum(1 for l in trace_links_to_create if l.target_artifact_type == "api_endpoint"),
            "security": sum(1 for l in trace_links_to_create if l.target_artifact_type == "security_threat"),
            "testing": sum(1 for l in trace_links_to_create if l.target_artifact_type == "test_case"),
            "tasks": sum(1 for l in trace_links_to_create if l.target_artifact_type == "project_task"),
            "srs": sum(1 for l in trace_links_to_create if l.target_artifact_type == "srs_section"),
        }

        return {
            "project_id": project_id,
            "summary": {
                "total_requirements": total_reqs,
                "mapped_requirements": mapped_reqs,
                "orphan_requirements": orphan_req_count,
                "requirement_traceability_coverage": coverage,
                "status_counts": status_counts,
                "artifact_counts": artifact_counts,
                "orphan_apis_count": len(orphan_apis),
                "orphan_tables_count": len(orphan_tables),
                "orphan_test_cases_count": len(orphan_tcs),
            },
            "links": trace_links_to_create,
            "orphan_requirements": orphan_reqs,
            "orphan_apis": orphan_apis,
            "orphan_tables": orphan_tables,
            "orphan_test_cases": orphan_tcs,
        }

    def get_traceability(
        self,
        db: Session,
        project_id: UUID,
        status_filter: Optional[str] = None,
        target_type_filter: Optional[str] = None
    ) -> Dict[str, Any]:
        """
        Retrieves the persisted traceability links and computes metrics from PostgreSQL.
        """
        query = select(RequirementTraceLink).where(RequirementTraceLink.project_id == project_id)

        if status_filter and status_filter.upper() != "ALL":
            query = query.where(RequirementTraceLink.validation_status == status_filter.upper())
        if target_type_filter:
            query = query.where(RequirementTraceLink.target_artifact_type == target_type_filter)

        links: List[RequirementTraceLink] = db.execute(query.order_by(RequirementTraceLink.created_at)).scalars().all()

        # Get project requirements for coverage
        req_count_res = db.execute(
            select(func.count(Requirement.id)).where(Requirement.project_id == project_id)
        ).scalar() or 0

        mapped_req_count = len(set(l.source_artifact_id for l in links))
        orphan_req_count = max(0, req_count_res - mapped_req_count)
        coverage = round((mapped_req_count / req_count_res * 100.0), 1) if req_count_res > 0 else 0.0

        status_counts = {
            "VALID": sum(1 for l in links if l.validation_status == "VALID"),
            "WARNING": sum(1 for l in links if l.validation_status == "WARNING"),
            "ERROR": sum(1 for l in links if l.validation_status == "ERROR"),
            "ORPHAN": orphan_req_count
        }

        artifact_counts = {
            "architecture": sum(1 for l in links if l.target_artifact_type == "architecture_component"),
            "database": sum(1 for l in links if l.target_artifact_type == "database_table"),
            "api": sum(1 for l in links if l.target_artifact_type == "api_endpoint"),
            "security": sum(1 for l in links if l.target_artifact_type == "security_threat"),
            "testing": sum(1 for l in links if l.target_artifact_type == "test_case"),
            "tasks": sum(1 for l in links if l.target_artifact_type == "project_task"),
            "srs": sum(1 for l in links if l.target_artifact_type == "srs_section"),
        }

        return {
            "project_id": project_id,
            "summary": {
                "total_requirements": req_count_res,
                "mapped_requirements": mapped_req_count,
                "orphan_requirements": orphan_req_count,
                "requirement_traceability_coverage": coverage,
                "status_counts": status_counts,
                "artifact_counts": artifact_counts,
                "orphan_apis_count": 0,
                "orphan_tables_count": 0,
                "orphan_test_cases_count": 0,
            },
            "links": links,
            "orphan_requirements": [],
            "orphan_apis": [],
            "orphan_tables": [],
            "orphan_test_cases": [],
        }

    def get_bidirectional_trace(
        self,
        db: Session,
        project_id: UUID,
        artifact_type: str,
        artifact_id: str
    ) -> Dict[str, Any]:
        """
        Retrieves bidirectional traceability links for a specific artifact from PostgreSQL.
        Answers both:
        - Forward: Requirement -> Downstream Artifacts
        - Reverse: Downstream Artifact -> Requirements
        """
        # Forward links (where artifact is the source)
        forward_links = db.execute(
            select(RequirementTraceLink).where(
                RequirementTraceLink.project_id == project_id,
                RequirementTraceLink.source_artifact_id == artifact_id
            )
        ).scalars().all()

        # Reverse links (where artifact is the target)
        reverse_links = db.execute(
            select(RequirementTraceLink).where(
                RequirementTraceLink.project_id == project_id,
                RequirementTraceLink.target_artifact_id == artifact_id
            )
        ).scalars().all()

        return {
            "project_id": project_id,
            "artifact_type": artifact_type,
            "artifact_id": artifact_id,
            "forward_links": forward_links,
            "reverse_links": reverse_links
        }

    # -------------------------------------------------------------------------
    # Internal Candidate Extractors
    # -------------------------------------------------------------------------

    def _extract_arch_candidates(self, arch: Optional[Architecture]) -> List[Dict[str, Any]]:
        candidates = []
        if not arch or not arch.components:
            return candidates
        for comp in arch.components:
            cid = comp.get("id") or comp.get("name")
            name = comp.get("name", "Component")
            desc = comp.get("description", "")
            resp_str = " ".join(comp.get("responsibilities", []))
            candidates.append({
                "id": cid,
                "name": name,
                "text": f"{name} {desc} {resp_str}".strip()
            })
        return candidates

    def _extract_table_candidates(self, db_schema: Optional[DatabaseSchema]) -> List[Dict[str, Any]]:
        candidates = []
        if not db_schema or not db_schema.tables:
            return candidates
        for table in db_schema.tables:
            tname = table.get("name") or table.get("table_name") or "table"
            desc = table.get("description", "")
            cols = " ".join([c.get("name", "") for c in table.get("columns", [])])
            candidates.append({
                "id": tname,
                "name": f"Table: {tname}",
                "text": f"{tname} {desc} {cols}".strip()
            })
        return candidates

    def _extract_api_candidates(self, api_spec: Optional[ApiSpecification]) -> List[Dict[str, Any]]:
        candidates = []
        if not api_spec or not api_spec.endpoints:
            return candidates
        for ep in api_spec.endpoints:
            method = ep.get("method", "GET")
            path = ep.get("path", "/")
            ep_id = f"{method} {path}"
            summary = ep.get("summary", "")
            desc = ep.get("description", "")
            candidates.append({
                "id": ep_id,
                "name": ep_id,
                "text": f"{method} {path} {summary} {desc}".strip()
            })
        return candidates

    def _extract_sec_candidates(self, sec_audit: Optional[SecurityAudit]) -> List[Dict[str, Any]]:
        candidates = []
        if not sec_audit or not sec_audit.threat_model:
            return candidates
        for threat in sec_audit.threat_model:
            tid = threat.get("threat_id", "THR")
            cat = threat.get("category", "Security Control")
            desc = threat.get("description", "")
            mit = threat.get("mitigation", "")
            candidates.append({
                "id": tid,
                "name": f"{tid}: {cat}",
                "text": f"{cat} {desc} {mit}".strip()
            })
        return candidates

    def _extract_test_candidates(self, test_cases: List[TestCase]) -> List[Dict[str, Any]]:
        candidates = []
        for tc in test_cases:
            candidates.append({
                "id": tc.test_case_id,
                "name": tc.title or f"Test: {tc.test_case_id}",
                "text": f"{tc.title or ''} {tc.scenario} {tc.expected_result}".strip()
            })
        return candidates

    def _extract_task_candidates(self, plan: Optional[ProjectPlan]) -> List[Dict[str, Any]]:
        candidates = []
        seen_ids = set()
        if not plan:
            return candidates
        wbs = plan.work_breakdown_structure or []
        for item in wbs:
            tid = item.get("id") or item.get("task_id") or "TSK"
            title = item.get("title") or item.get("name", "Task")
            desc = item.get("description", "")
            if tid not in seen_ids:
                seen_ids.add(tid)
                candidates.append({
                    "id": tid,
                    "name": f"{tid}: {title}",
                    "text": f"{title} {desc}".strip()
                })
        for sprint in (plan.sprints or []):
            for task in (sprint.get("tasks") or []):
                if isinstance(task, dict):
                    tid = task.get("task_id") or task.get("id") or "TSK"
                    title = task.get("title") or task.get("name", "Task")
                    desc = task.get("description", "")
                    if tid not in seen_ids:
                        seen_ids.add(tid)
                        candidates.append({
                            "id": tid,
                            "name": f"{tid}: {title}",
                            "text": f"{title} {desc}".strip()
                        })
        return candidates

    def _extract_srs_candidates(self, srs: Optional[SrsDocument]) -> List[Dict[str, Any]]:
        candidates = []
        if not srs or not srs.sections:
            return candidates
        for sec in srs.sections:
            sec_num = sec.get("section_number", 1)
            title = sec.get("title", f"Section {sec_num}")
            sec_id = f"SEC-{sec_num:02d}"
            purpose = sec.get("purpose", "")
            candidates.append({
                "id": sec_id,
                "name": f"{sec_id}: {title}",
                "text": f"{title} {purpose}".strip()
            })
        return candidates

    # -------------------------------------------------------------------------
    # Matching Engine
    # -------------------------------------------------------------------------

    def _find_matches(
        self,
        query: str,
        candidates: List[Dict[str, Any]],
        target_type: str,
        relationship_type: str
    ) -> List[Dict[str, Any]]:
        """
        Evaluates semantic similarity and linguistic keyword alignment between
        a requirement and candidate artifacts.
        """
        if not candidates or not query.strip():
            return []

        scored_matches: List[Tuple[float, Dict[str, Any], str, str]] = []

        query_tokens = set(re.findall(r'\b[a-zA-Z]{3,}\b', query.lower()))
        query_significant = {singularize(t) for t in query_tokens if t not in CORE_STOP_WORDS}

        for cand in candidates:
            cand_text = cand["text"]
            cand_tokens = set(re.findall(r'\b[a-zA-Z]{3,}\b', cand_text.lower()))
            cand_significant = {singularize(t) for t in cand_tokens if t not in CORE_STOP_WORDS}

            shared = query_significant.intersection(cand_significant)

            # Real semantic similarity
            score = semantic_service.similarity(query, cand_text)

            # Heuristic / semantic alignment rules (clearly documented):
            # 1. High confidence VALID: score >= 0.35 OR (score >= 0.20 and shared >= 2 tokens)
            # 2. WARNING: 0.15 <= score < 0.35
            # 3. Discard: score < 0.15 and no shared domain tokens
            if score >= 0.35 or (score >= 0.20 and len(shared) >= 2):
                status = "VALID"
                evidence = (
                    f"Strong semantic correspondence ({score:.3f}). "
                    f"Shared conceptual terms: {', '.join(sorted(list(shared))[:4])}."
                )
                scored_matches.append((score, cand, status, evidence))
            elif score >= 0.15 or len(shared) >= 2:
                status = "WARNING"
                evidence = (
                    f"Moderate semantic overlap ({score:.3f}). "
                    f"Shared context: {', '.join(sorted(list(shared))[:3]) if shared else 'related workflow'}."
                )
                scored_matches.append((score, cand, status, evidence))

        # Sort by similarity descending, take top 2 to avoid clutter
        scored_matches.sort(key=lambda x: x[0], reverse=True)
        top_matches = scored_matches[:2]

        results = []
        for score, cand, status, evidence in top_matches:
            results.append({
                "target_type": target_type,
                "target_id": cand["id"],
                "target_name": cand["name"],
                "relationship_type": relationship_type,
                "similarity_score": score,
                "validation_status": status,
                "evidence": evidence
            })
        return results

    def _create_link_model(
        self,
        project_id: UUID,
        req_id_str: str,
        req_name: str,
        match: Dict[str, Any]
    ) -> RequirementTraceLink:
        return RequirementTraceLink(
            project_id=project_id,
            source_artifact_type="requirement",
            source_artifact_id=req_id_str,
            source_artifact_name=req_name,
            target_artifact_type=match["target_type"],
            target_artifact_id=match["target_id"],
            target_artifact_name=match["target_name"],
            relationship_type=match["relationship_type"],
            similarity_score=match["similarity_score"],
            evidence=match["evidence"],
            validation_status=match["validation_status"]
        )


traceability_service = TraceabilityService()
