from app.routers.projects import router as projects_router
from app.routers.requirements import router as requirements_router
from app.routers.agents import router as agents_router

__all__ = ["projects_router", "requirements_router", "agents_router"]
