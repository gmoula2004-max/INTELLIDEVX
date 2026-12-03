"""
LangGraph Nodes for IntelliDevX Multi-Agent SDLC Orchestration.
Each node wraps an existing SDLC agent service without altering the underlying logic.
"""

import logging
from typing import Any, Dict, Optional
from uuid import UUID
from langchain_core.runnables import RunnableConfig
from sqlalchemy.orm import Session

from app.orchestration.state import ProjectState
from app.services.ada_service import execute_ada_for_project
from app.services.iris_service import execute_iris_for_project
from app.services.atlas_service import execute_atlas_for_project
from app.services.nova_service import execute_nova_for_project
from app.services.flux_service import execute_flux_for_project
from app.services.sentinel_service import execute_sentinel_for_project
from app.services.orion_service import execute_orion_for_project
from app.services.scribe_service import execute_scribe_for_project

logger = logging.getLogger(__name__)


def _get_db(config: Optional[RunnableConfig]) -> Session:
    """Extract database session from RunnableConfig or initialize fallback."""
    if config and "configurable" in config and "db" in config["configurable"]:
        return config["configurable"]["db"]
    from app.core.database import SessionLocal
    return SessionLocal()


def _safe_refresh_traceability(db: Session, project_id: UUID, agent_name: str) -> None:
    """
    Safely and incrementally refreshes traceability links and cross-artifact validation
    in PostgreSQL after an artifact-producing agent completes execution.
    Non-blocking: failures in background traceability do not interrupt the SDLC pipeline.
    """
    try:
        from app.services.traceability_service import traceability_service
        from app.services.validation_engine import validation_engine
        traceability_service.build_traceability(db, project_id)
        validation_engine.run_validation(db, project_id)
        logger.info(f"Continuous traceability refreshed in PostgreSQL following {agent_name} completion for project {project_id}.")
    except Exception as exc:
        logger.warning(f"Continuous traceability background refresh note after {agent_name}: {exc}")



def ada_node(state: ProjectState, config: Optional[RunnableConfig] = None) -> Dict[str, Any]:
    """
    Ada Node: Generates requirements from the project description.
    Maintains revision count when looping back from Iris.
    """
    if state.get("workflow_status") == "failed":
        return {}

    project_id = UUID(state["project_id"])
    db = _get_db(config)

    already_run = "ada" in state.get("completed_agents", [])
    current_revisions = state.get("revision_count", 0)
    revision_count = current_revisions + (1 if already_run else 0)
    revision_feedback = state.get("quality_report") if already_run else None

    try:
        if revision_feedback:
            result = execute_ada_for_project(project_id, db, revision_feedback=revision_feedback)
        else:
            result = execute_ada_for_project(project_id, db)
        if result.success and result.output:
            _safe_refresh_traceability(db, project_id, "ada")
            completed = list(dict.fromkeys(state.get("completed_agents", []) + ["ada"]))
            status_map = {**state.get("agent_status", {}), "ada": "completed"}
            return {
                "current_agent": "ada",
                "completed_agents": completed,
                "agent_status": status_map,
                "revision_count": revision_count,
                "requirements": result.output.get("functional_requirements", []),
                "workflow_status": "running"
            }
        else:
            return {
                "current_agent": "ada",
                "workflow_status": "failed",
                "agent_status": {**state.get("agent_status", {}), "ada": "failed"},
                "errors": state.get("errors", []) + [result.error or "Ada execution failed"]
            }
    except Exception as exc:
        logger.error(f"Error in ada_node: {exc}", exc_info=True)
        return {
            "current_agent": "ada",
            "workflow_status": "failed",
            "agent_status": {**state.get("agent_status", {}), "ada": "failed"},
            "errors": state.get("errors", []) + [f"Ada node exception: {str(exc)}"]
        }


def iris_node(state: ProjectState, config: Optional[RunnableConfig] = None) -> Dict[str, Any]:
    """
    Iris Node: Evaluates quality of generated requirements.
    Extracts average quality score used by conditional quality gate.
    """
    if state.get("workflow_status") == "failed":
        return {}

    project_id = UUID(state["project_id"])
    db = _get_db(config)

    try:
        result = execute_iris_for_project(project_id, None, db)
        if result.success and result.output:
            score = float(result.output.get("average_quality_score", 0.0))
            completed = list(dict.fromkeys(state.get("completed_agents", []) + ["iris"]))
            status_map = {**state.get("agent_status", {}), "iris": "completed"}
            return {
                "current_agent": "iris",
                "completed_agents": completed,
                "agent_status": status_map,
                "quality_report": result.output,
                "quality_score": score,
                "workflow_status": "running"
            }
        else:
            return {
                "current_agent": "iris",
                "workflow_status": "failed",
                "agent_status": {**state.get("agent_status", {}), "iris": "failed"},
                "errors": state.get("errors", []) + [result.error or "Iris execution failed"]
            }
    except Exception as exc:
        logger.error(f"Error in iris_node: {exc}", exc_info=True)
        return {
            "current_agent": "iris",
            "workflow_status": "failed",
            "agent_status": {**state.get("agent_status", {}), "iris": "failed"},
            "errors": state.get("errors", []) + [f"Iris node exception: {str(exc)}"]
        }


def quality_failure_node(state: ProjectState, config: Optional[RunnableConfig] = None) -> Dict[str, Any]:
    """
    Terminal node reached when requirements quality remains below threshold
    after the maximum allowed revisions. Halts workflow safely.
    """
    score = state.get("quality_score", 0.0)
    thresh = state.get("quality_threshold", 80.0)
    revs = state.get("revision_count", 0)
    err_msg = (
        f"Requirement quality score ({score}) remains below threshold ({thresh}) "
        f"after reaching maximum allowed revisions ({revs})."
    )
    return {
        "workflow_status": "failed",
        "current_agent": "iris",
        "errors": state.get("errors", []) + [err_msg]
    }


def atlas_node(state: ProjectState, config: Optional[RunnableConfig] = None) -> Dict[str, Any]:
    """
    Atlas Node: Synthesizes system architecture from approved requirements.
    """
    if state.get("workflow_status") == "failed":
        return {}

    project_id = UUID(state["project_id"])
    db = _get_db(config)

    try:
        result = execute_atlas_for_project(project_id, db)
        if result.success and result.output:
            _safe_refresh_traceability(db, project_id, "atlas")
            completed = list(dict.fromkeys(state.get("completed_agents", []) + ["atlas"]))
            status_map = {**state.get("agent_status", {}), "atlas": "completed"}
            return {
                "current_agent": "atlas",
                "completed_agents": completed,
                "agent_status": status_map,
                "architecture": result.output,
                "workflow_status": "running"
            }
        else:
            return {
                "current_agent": "atlas",
                "workflow_status": "failed",
                "agent_status": {**state.get("agent_status", {}), "atlas": "failed"},
                "errors": state.get("errors", []) + [result.error or "Atlas execution failed"]
            }
    except Exception as exc:
        logger.error(f"Error in atlas_node: {exc}", exc_info=True)
        return {
            "current_agent": "atlas",
            "workflow_status": "failed",
            "agent_status": {**state.get("agent_status", {}), "atlas": "failed"},
            "errors": state.get("errors", []) + [f"Atlas node exception: {str(exc)}"]
        }


def nova_node(state: ProjectState, config: Optional[RunnableConfig] = None) -> Dict[str, Any]:
    """
    Nova Node: Designs relational database schema from architecture & requirements.
    """
    if state.get("workflow_status") == "failed":
        return {}

    project_id = UUID(state["project_id"])
    db = _get_db(config)

    try:
        result = execute_nova_for_project(project_id, db)
        if result.success and result.output:
            _safe_refresh_traceability(db, project_id, "nova")
            completed = list(dict.fromkeys(state.get("completed_agents", []) + ["nova"]))
            status_map = {**state.get("agent_status", {}), "nova": "completed"}
            return {
                "current_agent": "nova",
                "completed_agents": completed,
                "agent_status": status_map,
                "database_schema": result.output,
                "workflow_status": "running"
            }
        else:
            return {
                "current_agent": "nova",
                "workflow_status": "failed",
                "agent_status": {**state.get("agent_status", {}), "nova": "failed"},
                "errors": state.get("errors", []) + [result.error or "Nova execution failed"]
            }
    except Exception as exc:
        logger.error(f"Error in nova_node: {exc}", exc_info=True)
        return {
            "current_agent": "nova",
            "workflow_status": "failed",
            "agent_status": {**state.get("agent_status", {}), "nova": "failed"},
            "errors": state.get("errors", []) + [f"Nova node exception: {str(exc)}"]
        }


def flux_node(state: ProjectState, config: Optional[RunnableConfig] = None) -> Dict[str, Any]:
    """
    Flux Node: Designs RESTful API specification from architecture & data model.
    """
    if state.get("workflow_status") == "failed":
        return {}

    project_id = UUID(state["project_id"])
    db = _get_db(config)

    try:
        result = execute_flux_for_project(project_id, db)
        if result.success and result.output:
            _safe_refresh_traceability(db, project_id, "flux")
            completed = list(dict.fromkeys(state.get("completed_agents", []) + ["flux"]))
            status_map = {**state.get("agent_status", {}), "flux": "completed"}
            return {
                "current_agent": "flux",
                "completed_agents": completed,
                "agent_status": status_map,
                "api_specification": result.output,
                "workflow_status": "running"
            }
        else:
            return {
                "current_agent": "flux",
                "workflow_status": "failed",
                "agent_status": {**state.get("agent_status", {}), "flux": "failed"},
                "errors": state.get("errors", []) + [result.error or "Flux execution failed"]
            }
    except Exception as exc:
        logger.error(f"Error in flux_node: {exc}", exc_info=True)
        return {
            "current_agent": "flux",
            "workflow_status": "failed",
            "agent_status": {**state.get("agent_status", {}), "flux": "failed"},
            "errors": state.get("errors", []) + [f"Flux node exception: {str(exc)}"]
        }


def sentinel_node(state: ProjectState, config: Optional[RunnableConfig] = None) -> Dict[str, Any]:
    """
    Sentinel Node: Performs security review and threat modeling.
    """
    if state.get("workflow_status") == "failed":
        return {}

    project_id = UUID(state["project_id"])
    db = _get_db(config)

    try:
        result = execute_sentinel_for_project(project_id, db)
        if result.success and result.output:
            # Generate and persist QA test cases from functional requirements
            try:
                from app.services.testing_service import generate_and_save_test_cases
                generate_and_save_test_cases(db, project_id)
            except Exception as tc_exc:
                logger.warning(f"Auto test cases generation note: {tc_exc}")

            _safe_refresh_traceability(db, project_id, "sentinel")
            completed = list(dict.fromkeys(state.get("completed_agents", []) + ["sentinel"]))
            status_map = {**state.get("agent_status", {}), "sentinel": "completed"}
            return {
                "current_agent": "sentinel",
                "completed_agents": completed,
                "agent_status": status_map,
                "security_audit": result.output,
                "workflow_status": "running"
            }
        else:
            return {
                "current_agent": "sentinel",
                "workflow_status": "failed",
                "agent_status": {**state.get("agent_status", {}), "sentinel": "failed"},
                "errors": state.get("errors", []) + [result.error or "Sentinel execution failed"]
            }
    except Exception as exc:
        logger.error(f"Error in sentinel_node: {exc}", exc_info=True)
        return {
            "current_agent": "sentinel",
            "workflow_status": "failed",
            "agent_status": {**state.get("agent_status", {}), "sentinel": "failed"},
            "errors": state.get("errors", []) + [f"Sentinel node exception: {str(exc)}"]
        }


def orion_node(state: ProjectState, config: Optional[RunnableConfig] = None) -> Dict[str, Any]:
    """
    Orion Node: Synthesizes agile sprints, tasks, and project milestones.
    """
    if state.get("workflow_status") == "failed":
        return {}

    project_id = UUID(state["project_id"])
    db = _get_db(config)

    try:
        result = execute_orion_for_project(project_id, db)
        if result.success and result.output:
            _safe_refresh_traceability(db, project_id, "orion")
            completed = list(dict.fromkeys(state.get("completed_agents", []) + ["orion"]))
            status_map = {**state.get("agent_status", {}), "orion": "completed"}
            return {
                "current_agent": "orion",
                "completed_agents": completed,
                "agent_status": status_map,
                "project_plan": result.output,
                "workflow_status": "running"
            }
        else:
            return {
                "current_agent": "orion",
                "workflow_status": "failed",
                "agent_status": {**state.get("agent_status", {}), "orion": "failed"},
                "errors": state.get("errors", []) + [result.error or "Orion execution failed"]
            }
    except Exception as exc:
        logger.error(f"Error in orion_node: {exc}", exc_info=True)
        return {
            "current_agent": "orion",
            "workflow_status": "failed",
            "agent_status": {**state.get("agent_status", {}), "orion": "failed"},
            "errors": state.get("errors", []) + [f"Orion node exception: {str(exc)}"]
        }


def scribe_node(state: ProjectState, config: Optional[RunnableConfig] = None) -> Dict[str, Any]:
    """
    Scribe Node: Generates the comprehensive SRS document.
    Marks workflow_status as 'completed' on success.
    """
    if state.get("workflow_status") == "failed":
        return {}

    project_id = UUID(state["project_id"])
    db = _get_db(config)

    try:
        result = execute_scribe_for_project(project_id, db)
        if result.success and result.output:
            _safe_refresh_traceability(db, project_id, "scribe")
            completed = list(dict.fromkeys(state.get("completed_agents", []) + ["scribe"]))
            status_map = {**state.get("agent_status", {}), "scribe": "completed"}
            return {
                "current_agent": "scribe",
                "completed_agents": completed,
                "agent_status": status_map,
                "srs_document": result.output,
                "workflow_status": "completed"
            }
        else:
            return {
                "current_agent": "scribe",
                "workflow_status": "failed",
                "agent_status": {**state.get("agent_status", {}), "scribe": "failed"},
                "errors": state.get("errors", []) + [result.error or "Scribe execution failed"]
            }
    except Exception as exc:
        logger.error(f"Error in scribe_node: {exc}", exc_info=True)
        return {
            "current_agent": "scribe",
            "workflow_status": "failed",
            "agent_status": {**state.get("agent_status", {}), "scribe": "failed"},
            "errors": state.get("errors", []) + [f"Scribe node exception: {str(exc)}"]
        }
