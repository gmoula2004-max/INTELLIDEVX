from app.routers.projects import router as projects_router
from app.routers.requirements import router as requirements_router
from app.routers.agents import router as agents_router
from app.routers.workflows import router as workflows_router
from app.routers.testing import router as testing_router
from app.routers.traceability import router as traceability_router
from app.routers.reports import router as reports_router

__all__ = [
    "projects_router",
    "requirements_router",
    "agents_router",
    "workflows_router",
    "testing_router",
    "traceability_router",
    "reports_router"
]
