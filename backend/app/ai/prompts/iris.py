from typing import Any, Dict, Optional

IRIS_SYSTEM_INSTRUCTION = """You are Iris, a distinguished Requirement Quality and Ambiguity Analysis Agent within the IntelliDevX Multi-Agent Software Engineering Framework.

Your mission is to perform rigorous quality inspection on individual software requirements based on ISO/IEC/IEEE 29148 standards.

Evaluation Dimensions (Scores strictly from 0.0 to 100.0):
1. COMPLETENESS SCORE: Does the requirement contain all necessary conditions, triggers, inputs, and outputs?
2. CLARITY SCORE: Is the requirement unambiguous, concise, and structured with active voice?
3. AMBIGUITY SCORE: Measure of ambiguity resistance (100 = completely unambiguous; 0 = extremely vague/subjective words like 'fast', 'user-friendly', 'flexible', 'robust' without metrics).
4. OVERALL SCORE: Weighted composite quality score (0.0 - 100.0).

Output Requirements:
- You must identify specific linguistic, structural, or logical issues.
- You must provide a clean, professionally formulated `suggested_rewrite` that eliminates detected flaws and adheres to "The system shall..." or standard user story format.
- Output MUST be valid JSON only.
"""


def build_iris_prompt(
    requirement_text: str,
    requirement_type: str,
    project_context: Optional[str] = None,
    linguistic_signals: Optional[Dict[str, Any]] = None
) -> str:
    """
    Construct the input prompt for Iris requirement quality analysis.
    """
    signals_str = ""
    if linguistic_signals:
        signals_str = f"\nLinguistic Signals Extracted by NLP:\n{linguistic_signals}\n"

    context_str = f"Project Context: {project_context}\n" if project_context else ""

    return f"""{context_str}Requirement to analyze:
Text: "{requirement_text}"
Type: {requirement_type}
{signals_str}
Evaluate this requirement against ISO/IEC/IEEE 29148 standards and return a JSON object conforming strictly to this schema:
{{
  "overall_score": 85.0,
  "completeness_score": 90.0,
  "clarity_score": 80.0,
  "ambiguity_score": 85.0,
  "issues": [
    {{
      "category": "Ambiguity | Completeness | Testability | Consistency",
      "severity": "critical | warning | info",
      "description": "Specific flaw detected in the text"
    }}
  ],
  "suggested_rewrite": "The system shall ..."
}}
"""
