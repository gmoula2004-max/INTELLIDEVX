from typing import Optional, Tuple
from app.core.config import settings


def evaluate_quality_gate(
    overall_score: float,
    threshold: Optional[float] = None
) -> Tuple[str, bool]:
    """
    Evaluates a requirement's quality score against a configurable quality gate threshold.

    Returns:
        (status_string, is_approved)
        e.g. ("approved", True) or ("needs_revision", False)
    """
    effective_threshold = threshold if threshold is not None else settings.QUALITY_THRESHOLD
    if overall_score >= effective_threshold:
        return "approved", True
    return "needs_revision", False
