from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.core.config import settings
from app.routers import (
    projects_router,
    requirements_router,
    agents_router,
    workflows_router,
    testing_router,
    traceability_router,
    reports_router
)

# Initialize FastAPI application
app = FastAPI(
    title="IntelliDevX Backend",
    version="1.0.0",
    description="Backend service for IntelliDevX multi-agent SDLC automation.",
    docs_url="/docs",
    redoc_url="/redoc",
    openapi_url="/openapi.json"
)

# Configure CORS Middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include API Routers
app.include_router(projects_router)
app.include_router(requirements_router)
app.include_router(agents_router)
app.include_router(workflows_router)
app.include_router(testing_router)
app.include_router(traceability_router)
app.include_router(reports_router)


@app.get("/", tags=["Root"])
async def root():
    """Root endpoint identifying the IntelliDevX backend service."""
    return {
        "message": "Welcome to IntelliDevX Backend API",
        "service": "IntelliDevX Backend",
        "version": "1.0.0",
        "docs_url": "/docs"
    }


@app.get("/health", tags=["Health"])
async def health_check():
    """Basic health check endpoint."""
    return {
        "status": "ok",
        "service": "IntelliDevX Backend"
    }
