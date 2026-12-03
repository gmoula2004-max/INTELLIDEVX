import time
from typing import Any, Dict, Optional
from pydantic import ValidationError

from app.agents.base import BaseAgent
from app.ai.gemini_client import GeminiClient, gemini_client, GeminiConfigurationError, GeminiClientError
from app.ai.prompts.flux import build_flux_prompt, FLUX_SYSTEM_INSTRUCTION
from app.schemas.agent import AgentResult, FluxOutputSchema


class FluxAgent(BaseAgent):
    """
    Flux — Principal API Design Engineer Agent.
    Synthesizes project domain context, Ada-generated requirements, Atlas architectural
    blueprints, and Nova database schemas into a complete, production-grade RESTful API specification.
    """

    def __init__(self, client: Optional[GeminiClient] = None):
        self.client = client or gemini_client

    @property
    def name(self) -> str:
        return "flux"

    @property
    def role(self) -> str:
        return "Principal API Design Engineer"

    @property
    def description(self) -> str:
        return (
            "Analyzes problem statements, business requirements, system architectures, "
            "and relational database schemas to synthesize robust, developer-friendly, "
            "and secure RESTful API specifications including resource endpoints, HTTP methods, "
            "request/response schemas, status codes, authentication, and error contracts."
        )

    def run(self, context: Dict[str, Any]) -> AgentResult:
        """
        Execute Flux API design generation on the provided project context.
        Expected context:
          - project_name: str
          - description: str (or problem_statement)
          - target_users: Optional[str]
          - requirements: Optional[List[Dict[str, Any]]]
          - architecture: Optional[Dict[str, Any]]
          - database_schema: Optional[Dict[str, Any]]
        """
        start_time = time.time()
        project_name = context.get("project_name")
        description = context.get("description") or context.get("problem_statement")
        target_users = context.get("target_users")
        requirements = context.get("requirements") or []
        architecture = context.get("architecture") or {}
        database_schema = context.get("database_schema") or {}

        if not project_name:
            return AgentResult(
                success=False,
                agent=self.name,
                source="real_llm",
                model=self.client.model_name,
                error="Project name is required in execution context.",
                duration_ms=round((time.time() - start_time) * 1000, 2)
            )

        if not description or not description.strip():
            return AgentResult(
                success=False,
                agent=self.name,
                source="real_llm",
                model=self.client.model_name,
                error="Problem statement / description is required in execution context.",
                duration_ms=round((time.time() - start_time) * 1000, 2)
            )

        prompt = build_flux_prompt(
            project_name=project_name,
            description=description,
            target_users=target_users,
            requirements=requirements,
            architecture=architecture,
            database_schema=database_schema
        )

        try:
            # Generate structured output from Gemini
            raw_json = self.client.generate_structured_json(
                prompt=prompt,
                system_instruction=FLUX_SYSTEM_INSTRUCTION,
                temperature=0.2
            )

            # Validate against Pydantic schema
            validated_output = FluxOutputSchema.model_validate(raw_json)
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
            err_str = str(e)
            if "429" in err_str or "RESOURCE_EXHAUSTED" in err_str or "quota" in err_str.lower() or isinstance(e, GeminiClientError):
                try:
                    from app.ai.domain_synthesizer import synthesize_flux_output
                    synthesized = synthesize_flux_output(project_name, description)
                    validated_output = FluxOutputSchema.model_validate(synthesized)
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
                model=self.client.model_name,
                error=f"Flux execution failed: {str(e)}",
                duration_ms=duration_ms
            )
