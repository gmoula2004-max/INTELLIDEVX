"""
Structural Complexity and Effort Estimator for IntelliDevX.

NOTE: This is a DETERMINISTIC STRUCTURAL HEURISTIC ESTIMATOR.
It does NOT claim to be a trained machine learning model or neural network.
All scores, effort projections, and risk factors are derived mathematically
from graph and artifact metrics (actors, entities, relationships, workflows, constraints).
"""

import logging
from typing import Any, Dict, List, Optional

from app.schemas.blueprint import DomainBlueprint

logger = logging.getLogger(__name__)


class StructuralComplexityEstimator:
    """
    Deterministic complexity and risk estimator analyzing blueprint topology,
    data relationships, workflow step depth, and constraint density.
    """

    @staticmethod
    def estimate(
        blueprint: DomainBlueprint,
        num_requirements: Optional[int] = None,
        num_nfrs: Optional[int] = None
    ) -> Dict[str, Any]:
        """
        Calculates explainable structural complexity metrics from a canonical DomainBlueprint.
        """
        actor_count = len(blueprint.actors)
        entity_count = len(blueprint.entities)
        rel_count = len(blueprint.relationships)
        workflow_count = len(blueprint.workflows)
        module_count = len(blueprint.modules)
        rule_count = len(blueprint.business_rules)
        constraint_count = len(blueprint.constraints)

        total_workflow_steps = sum(len(w.steps) for w in blueprint.workflows) if blueprint.workflows else 0
        req_count = num_requirements if num_requirements is not None else max(10, entity_count * 3)
        nfr_count = num_nfrs if num_nfrs is not None else max(5, constraint_count + 3)

        # Explainable feature weights based on software engineering function point analysis
        weighted_score = (
            (actor_count * 2.0) +
            (entity_count * 3.5) +
            (rel_count * 2.5) +
            (workflow_count * 4.0) +
            (total_workflow_steps * 0.75) +
            (rule_count * 1.5) +
            (constraint_count * 2.0) +
            (module_count * 3.0) +
            (req_count * 0.5)
        )

        # Normalized index on 1 to 100 scale
        normalized_complexity = min(100.0, max(5.0, round(weighted_score, 1)))

        if normalized_complexity >= 75.0:
            level = "High"
            effort_sprints = max(6, round(normalized_complexity / 12.0))
            story_points = effort_sprints * 20
        elif normalized_complexity >= 45.0:
            level = "Moderate"
            effort_sprints = max(3, round(normalized_complexity / 14.0))
            story_points = effort_sprints * 16
        else:
            level = "Low"
            effort_sprints = max(1, round(normalized_complexity / 18.0))
            story_points = effort_sprints * 12

        # Risk factor identification
        risk_factors: List[str] = []
        if entity_count > 0 and (rel_count / entity_count) >= 1.5:
            risk_factors.append(f"High data entity coupling: {rel_count} relationships across {entity_count} entities.")
        if any(len(w.steps) >= 5 for w in blueprint.workflows):
            risk_factors.append("Complex multi-step sequential workflows require distributed state transaction handling.")
        if constraint_count >= 4:
            risk_factors.append(f"Strict operational constraints ({constraint_count} constraints) may require specialized architecture.")
        if actor_count >= 4:
            risk_factors.append(f"Multi-role authorization complexity: {actor_count} distinct roles interacting with system.")
        if not risk_factors:
            risk_factors.append("Standard domain complexity with low architectural risk.")

        return {
            "methodology": "Deterministic Structural Heuristic (Explainable Rule-Based)",
            "complexity_score": normalized_complexity,
            "complexity_level": level,
            "estimated_effort_sprints": effort_sprints,
            "estimated_story_points": story_points,
            "metrics": {
                "actor_count": actor_count,
                "entity_count": entity_count,
                "relationship_count": rel_count,
                "workflow_count": workflow_count,
                "total_workflow_steps": total_workflow_steps,
                "module_count": module_count,
                "business_rules_count": rule_count,
                "constraints_count": constraint_count,
            },
            "risk_factors": risk_factors
        }


complexity_estimator = StructuralComplexityEstimator()
