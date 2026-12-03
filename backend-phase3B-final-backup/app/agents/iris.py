import re
import time
from typing import Any, Dict, List, Optional
import spacy
from pydantic import ValidationError

from app.agents.base import BaseAgent
from app.ai.gemini_client import GeminiClient, gemini_client, GeminiConfigurationError, GeminiClientError
from app.ai.prompts.iris import build_iris_prompt, IRIS_SYSTEM_INSTRUCTION
from app.schemas.agent import AgentResult, IrisRequirementQualitySchema


# Common ambiguous/vague words and phrases that often violate ISO/IEC/IEEE 29148
VAGUE_TERMS = [
    "user-friendly", "real-time", "state-of-the-art", "and/or", "as needed", "if possible",
    "fast", "quick", "rapid", "instant", "easy", "simple", "intuitive", "seamless",
    "robust", "scalable", "efficient", "adequate", "sufficient", "flexible", "modern",
    "etc", "approximately", "reasonable"
]


class IrisAgent(BaseAgent):
    """
    Iris — Requirement Quality & Ambiguity Analysis Agent.
    Combines spaCy linguistic signals with Google Gemini semantic reasoning.
    """

    def __init__(self, client: Optional[GeminiClient] = None):
        self.client = client or gemini_client
        self._nlp = None

    @property
    def name(self) -> str:
        return "iris"

    @property
    def role(self) -> str:
        return "Requirement Quality & Ambiguity Engineer"

    @property
    def description(self) -> str:
        return (
            "Analyzes software requirements using hybrid NLP linguistic metrics and "
            "LLM reasoning to detect ambiguity, evaluate completeness and clarity, "
            "and produce actionable suggested rewrites."
        )

    def _get_nlp(self):
        """Lazily load spaCy model with blank English fallback."""
        if self._nlp is None:
            try:
                self._nlp = spacy.load("en_core_web_sm")
            except Exception:
                self._nlp = spacy.blank("en")
        return self._nlp

    def extract_linguistic_signals(self, text: str) -> Dict[str, Any]:
        """
        Use spaCy and pattern recognition for deterministic NLP analysis:
        - Token & word count
        - Passive voice detection
        - Detection of ambiguous / subjective terms & phrases
        """
        nlp = self._get_nlp()
        doc = nlp(text)

        words = [token.text.lower() for token in doc if not token.is_punct and not token.is_space]
        text_lower = text.lower()

        # Find all vague single words and multi-word/hyphenated phrases
        vague_found = []
        for term in VAGUE_TERMS:
            # Match term with word boundary
            pattern = r"\b" + re.escape(term) + r"\b"
            if re.search(pattern, text_lower):
                vague_found.append(term)

        # Check for passive voice structures
        passive_detected = False
        if doc.has_annotation("DEP"):
            passive_detected = any(token.dep_ in ("auxpass", "aux:pass", "agent") for token in doc)
        else:
            passive_pattern = re.compile(r"\b(is|are|was|were|be|been|being)\s+([a-z]+ed|[a-z]+en)\b", re.IGNORECASE)
            passive_detected = bool(passive_pattern.search(text))

        return {
            "token_count": len(doc),
            "word_count": len(words),
            "vague_terms_count": len(vague_found),
            "vague_terms": list(set(vague_found)),
            "passive_voice_detected": passive_detected,
            "has_shall": bool(re.search(r"\bshall\b", text, re.IGNORECASE)),
            "is_user_story_format": bool(re.search(r"As a .* I want .* so that .*", text, re.IGNORECASE))
        }

    def run(self, context: Dict[str, Any]) -> AgentResult:
        """
        Execute Iris requirement quality analysis.
        Expected context:
          - requirement_text: str (required)
          - requirement_type: Optional[str] (default 'functional')
          - project_context: Optional[str]
        """
        start_time = time.time()
        requirement_text = context.get("requirement_text")
        requirement_type = context.get("requirement_type", "functional")
        project_context = context.get("project_context")

        if not requirement_text or not requirement_text.strip():
            return AgentResult(
                success=False,
                agent=self.name,
                source="real_llm",
                model=self.client.model_name,
                error="Requirement text is required for Iris quality analysis.",
                duration_ms=round((time.time() - start_time) * 1000, 2)
            )

        # 1. Linguistic preprocessing with spaCy
        linguistic_signals = self.extract_linguistic_signals(requirement_text)

        # 2. Build prompt with NLP signals
        prompt = build_iris_prompt(
            requirement_text=requirement_text,
            requirement_type=requirement_type,
            project_context=project_context,
            linguistic_signals=linguistic_signals
        )

        try:
            # 3. Deep semantic reasoning from Gemini
            raw_json = self.client.generate_structured_json(
                prompt=prompt,
                system_instruction=IRIS_SYSTEM_INSTRUCTION,
                temperature=0.1
            )

            # Attach linguistic signals into analysis
            raw_json["linguistic_metrics"] = linguistic_signals

            # 4. Validate output schema
            validated_output = IrisRequirementQualitySchema.model_validate(raw_json)
            duration_ms = round((time.time() - start_time) * 1000, 2)

            return AgentResult(
                success=True,
                agent=self.name,
                source="real_llm",
                model=self.client.model_name,
                output=validated_output.model_dump(),
                error=None,
                duration_ms=duration_ms
            )

        except GeminiConfigurationError as gce:
            duration_ms = round((time.time() - start_time) * 1000, 2)
            return AgentResult(
                success=False,
                agent=self.name,
                source="real_llm",
                model=self.client.model_name,
                error=str(gce),
                duration_ms=duration_ms
            )
        except ValidationError as ve:
            duration_ms = round((time.time() - start_time) * 1000, 2)
            return AgentResult(
                success=False,
                agent=self.name,
                source="real_llm",
                model=self.client.model_name,
                error=f"Model output failed schema validation: {str(ve)}",
                duration_ms=duration_ms
            )
        except Exception as e:
            duration_ms = round((time.time() - start_time) * 1000, 2)
            return AgentResult(
                success=False,
                agent=self.name,
                source="real_llm",
                model=self.client.model_name,
                error=f"Iris execution failed: {str(e)}",
                duration_ms=duration_ms
            )
