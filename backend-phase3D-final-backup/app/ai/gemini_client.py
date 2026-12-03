import json
import re
from typing import Any, Dict, Optional
from google import genai
from google.genai import types

from app.core.config import settings


class GeminiClientError(Exception):
    """Base exception for Gemini client interactions."""
    pass


class GeminiConfigurationError(GeminiClientError):
    """Raised when Gemini API key is missing or misconfigured."""
    pass


class GeminiClient:
    """
    Client for interacting with Google Gemini API using the official google-genai SDK.
    Encapsulates client initialization, structured JSON generation, and error handling.
    """

    def __init__(self, api_key: Optional[str] = None, model: Optional[str] = None):
        self._api_key = api_key or settings.GEMINI_API_KEY
        self._model = model or settings.GEMINI_MODEL
        self._client: Optional[genai.Client] = None

    @property
    def model_name(self) -> str:
        return self._model

    def _get_client(self) -> genai.Client:
        """Lazily initialize the google-genai client."""
        if not self._api_key or self._api_key.strip() == "" or self._api_key == "your_gemini_api_key_here":
            raise GeminiConfigurationError(
                "Gemini API is not configured. Please provide a valid GEMINI_API_KEY in your .env file."
            )
        if self._client is None:
            self._client = genai.Client(api_key=self._api_key)
        return self._client

    def generate_text(
        self,
        prompt: str,
        system_instruction: Optional[str] = None,
        temperature: float = 0.2
    ) -> str:
        """
        Generate natural language text from Gemini.
        """
        client = self._get_client()
        try:
            config = types.GenerateContentConfig(
                temperature=temperature,
                system_instruction=system_instruction
            )
            response = client.models.generate_content(
                model=self._model,
                contents=prompt,
                config=config
            )
            if not response or not response.text:
                raise GeminiClientError("Gemini returned an empty response.")
            return response.text
        except GeminiConfigurationError:
            raise
        except Exception as e:
            raise GeminiClientError(f"Gemini generation error: {str(e)}") from e

    def generate_structured_json(
        self,
        prompt: str,
        system_instruction: Optional[str] = None,
        temperature: float = 0.2
    ) -> Dict[str, Any]:
        """
        Generate and parse structured JSON response from Gemini.
        Ensures markdown codeblocks are sanitized and valid JSON is returned.
        """
        client = self._get_client()
        try:
            config = types.GenerateContentConfig(
                temperature=temperature,
                response_mime_type="application/json",
                system_instruction=system_instruction
            )
            response = client.models.generate_content(
                model=self._model,
                contents=prompt,
                config=config
            )
            if not response or not response.text:
                raise GeminiClientError("Gemini returned an empty response.")

            raw_text = response.text.strip()
            # Clean possible markdown json wrapper
            if raw_text.startswith("```"):
                raw_text = re.sub(r"^```(?:json)?\s*", "", raw_text, flags=re.IGNORECASE)
                raw_text = re.sub(r"\s*```$", "", raw_text)
            
            return json.loads(raw_text)
        except GeminiConfigurationError:
            raise
        except json.JSONDecodeError as jde:
            raise GeminiClientError(f"Failed to parse Gemini output as JSON: {str(jde)}") from jde
        except Exception as e:
            raise GeminiClientError(f"Gemini structured generation failed: {str(e)}") from e


# Singleton instance
gemini_client = GeminiClient()
