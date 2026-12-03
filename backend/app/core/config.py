from typing import List, Union
from pydantic import field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """
    IntelliDevX Backend Configuration Settings using Pydantic Settings.
    Environment variables are automatically loaded from .env if present.
    """
    PROJECT_NAME: str = "IntelliDevX Backend"
    VERSION: str = "1.0.0"
    DESCRIPTION: str = (
        "Backend service supporting the IntelliDevX Multi-Agent AI Framework "
        "for intelligent requirements engineering and Software Development Lifecycle (SDLC) automation."
    )
    API_V1_STR: str = "/api/v1"
    
    # Environment & Database
    DATABASE_URL: str = "postgresql+psycopg://username:password@localhost:5432/intellidevx"
    CORS_ORIGINS: Union[List[str], str] = ["http://localhost:5173"]

    # AI & LLM Configuration
    GEMINI_API_KEY: str = ""
    GEMINI_MODEL: str = "gemini-3.1-flash-lite"

    # Quality Gate Configuration
    QUALITY_THRESHOLD: float = 80.0
    MAX_REQUIREMENT_REVISIONS: int = 2

    @property
    def cors_origins_list(self) -> List[str]:
        """Ensure CORS origins are always returned as a list of strings."""
        if isinstance(self.CORS_ORIGINS, str):
            return [origin.strip() for origin in self.CORS_ORIGINS.split(",") if origin.strip()]
        return self.CORS_ORIGINS

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=True,
        extra="ignore"
    )


settings = Settings()
