import pytest
from httpx import AsyncClient, ASGITransport
from app.main import app
from app.core.config import settings
from app.core.database import engine, Base, SessionLocal


def test_config_settings():
    """Verify core configuration settings and CORS list property."""
    assert settings.PROJECT_NAME == "IntelliDevX Backend"
    assert settings.VERSION == "1.0.0"
    assert isinstance(settings.cors_origins_list, list)
    assert "http://localhost:5173" in settings.cors_origins_list


def test_database_engine_and_session():
    """Verify SQLAlchemy engine and sessionmaker initialization."""
    assert engine is not None
    assert SessionLocal is not None
    assert Base is not None


@pytest.mark.asyncio
async def test_root_endpoint():
    """Verify GET / returns 200 and expected payload."""
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        response = await client.get("/")
        assert response.status_code == 200
        data = response.json()
        assert data["service"] == "IntelliDevX Backend"
        assert data["version"] == "1.0.0"
        assert data["docs_url"] == "/docs"


@pytest.mark.asyncio
async def test_health_endpoint():
    """Verify GET /health returns 200 and status ok."""
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        response = await client.get("/health")
        assert response.status_code == 200
        data = response.json()
        assert data == {
            "status": "ok",
            "service": "IntelliDevX Backend"
        }


@pytest.mark.asyncio
async def test_docs_endpoint():
    """Verify GET /docs and /openapi.json return 200."""
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        docs_resp = await client.get("/docs")
        assert docs_resp.status_code == 200
        
        openapi_resp = await client.get("/openapi.json")
        assert openapi_resp.status_code == 200
        openapi_data = openapi_resp.json()
        assert openapi_data["info"]["title"] == "IntelliDevX Backend"
        assert openapi_data["info"]["version"] == "1.0.0"


@pytest.mark.asyncio
async def test_cors_headers():
    """Verify CORS preflight/headers allow http://localhost:5173."""
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        response = await client.get(
            "/health",
            headers={"Origin": "http://localhost:5173"}
        )
        assert response.status_code == 200
        assert response.headers.get("access-control-allow-origin") == "http://localhost:5173"
        assert response.headers.get("access-control-allow-credentials") == "true"
