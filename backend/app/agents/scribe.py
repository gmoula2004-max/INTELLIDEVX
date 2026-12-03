import time
from typing import Any, Dict, Optional
from pydantic import ValidationError

from app.agents.base import BaseAgent
from app.ai.gemini_client import GeminiClient, gemini_client, GeminiConfigurationError, GeminiClientError
from app.ai.prompts.scribe import build_scribe_prompt, SCRIBE_SYSTEM_INSTRUCTION
from app.core.config import settings
from app.schemas.agent import AgentResult, ScribeOutputSchema


class ScribeAgent(BaseAgent):
    """
    Scribe — Principal Documentation and SRS Engineer Agent.
    Transforms domain context and all upstream engineering specifications (Ada requirements,
    Iris quality audits, Atlas architecture, Nova database schemas, Flux API contracts,
    Sentinel security audits, and Orion delivery plans) into a comprehensive Software
    Requirements Specification (SRS) aligned with IEEE/ISO/IEC 29148 practices.
    """

    def __init__(self, client: Optional[GeminiClient] = None):
        self.client = client or gemini_client

    @property
    def name(self) -> str:
        return "scribe"

    @property
    def role(self) -> str:
        return "Principal Documentation and SRS Engineer"

    @property
    def description(self) -> str:
        return (
            "Synthesizes all validated upstream engineering artifacts into a coherent, structured, "
            "professional Software Requirements Specification (SRS) aligned with common IEEE/ISO/IEC 29148 "
            "practices, complete with end-to-end requirement traceability and full Markdown export."
        )

    def run(self, context: Dict[str, Any]) -> AgentResult:
        """
        Execute Scribe SRS documentation synthesis on the provided project context.
        Expected context:
          - project_name: str
          - description: str (or problem_statement)
          - target_users: Optional[str]
          - requirements: Optional[List[Dict[str, Any]]]
          - quality_analyses: Optional[List[Dict[str, Any]]]
          - architecture: Optional[Dict[str, Any]]
          - database_schema: Optional[Dict[str, Any]]
          - api_specification: Optional[Dict[str, Any]]
          - security_audit: Optional[Dict[str, Any]]
          - project_plan: Optional[Dict[str, Any]]
        """
        start_time = time.time()
        project_name = context.get("project_name")
        description = context.get("description") or context.get("problem_statement")
        target_users = context.get("target_users")
        requirements = context.get("requirements") or []
        quality_analyses = context.get("quality_analyses") or []
        architecture = context.get("architecture") or {}
        database_schema = context.get("database_schema") or {}
        api_specification = context.get("api_specification") or {}
        security_audit = context.get("security_audit") or {}
        project_plan = context.get("project_plan") or {}

        model_name = getattr(self.client, "model_name", settings.GEMINI_MODEL)
        if hasattr(model_name, "_mock_name"):
            model_name = settings.GEMINI_MODEL

        if not project_name:
            return AgentResult(
                success=False,
                agent=self.name,
                source="real_llm",
                model=str(model_name),
                error="Project name is required in execution context.",
                duration_ms=round((time.time() - start_time) * 1000, 2)
            )

        if not description or not description.strip():
            return AgentResult(
                success=False,
                agent=self.name,
                source="real_llm",
                model=str(model_name),
                error="Problem statement / description is required in execution context.",
                duration_ms=round((time.time() - start_time) * 1000, 2)
            )

        prompt = build_scribe_prompt(
            project_name=project_name,
            description=description,
            target_users=target_users,
            requirements=requirements,
            quality_analyses=quality_analyses,
            architecture=architecture,
            database_schema=database_schema,
            api_specification=api_specification,
            security_audit=security_audit,
            project_plan=project_plan
        )

        try:
            # Generate structured output from Gemini
            raw_json = self.client.generate_structured_json(
                prompt=prompt,
                system_instruction=SCRIBE_SYSTEM_INSTRUCTION,
                temperature=0.2
            )

            # Validate against Pydantic schema
            validated_output = ScribeOutputSchema.model_validate(raw_json)
            duration_ms = round((time.time() - start_time) * 1000, 2)

            return AgentResult(
                success=True,
                agent=self.name,
                source="real_llm",
                model=str(model_name),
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
                model=str(model_name),
                error=str(gce),
                duration_ms=duration_ms
            )
        except ValidationError as ve:
            duration_ms = round((time.time() - start_time) * 1000, 2)
            return AgentResult(
                success=False,
                agent=self.name,
                source="real_llm",
                model=str(model_name),
                error=f"Model output failed schema validation: {str(ve)}",
                duration_ms=duration_ms
            )
        except Exception as e:
            logger_err = str(e)
            if "429" in logger_err or "RESOURCE_EXHAUSTED" in logger_err or "quota" in logger_err.lower() or isinstance(e, GeminiClientError):
                try:
                    from app.ai.domain_synthesizer import synthesize_scribe_output
                    synthesized = synthesize_scribe_output(project_name, description)
                    validated_output = ScribeOutputSchema.model_validate(synthesized)
                    duration_ms = round((time.time() - start_time) * 1000, 2)
                    return AgentResult(
                        success=True,
                        agent=self.name,
                        source="domain_synthesizer",
                        model="resilient-domain-synthesizer",
                        output=validated_output.model_dump(),
                        error=None,
                        duration_ms=duration_ms
                    )
                except Exception:
                    pass
            duration_ms = round((time.time() - start_time) * 1000, 2)
            return AgentResult(
                success=False,
                agent=self.name,
                source="real_llm",
                model=str(model_name),
                error=f"Scribe execution failed: {logger_err}",
                duration_ms=duration_ms
            )
