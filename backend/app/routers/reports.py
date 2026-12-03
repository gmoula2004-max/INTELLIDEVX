"""
Reports Router for Phase 8: Professional Artifact Export & Complete SDLC Reporting.
Serves 12 dedicated report endpoints supporting PDF, JSON (for preview), and Markdown.
Strictly project-scoped, read-only, and sanitized.
"""

import re
from typing import Literal, Optional
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, Response, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.services.report_service import report_service
from app.schemas.reports import (
    ReportListResponse,
    RequirementsReportData,
    QualityReportData,
    ArchitectureReportData,
    DatabaseReportData,
    ApiReportData,
    SecurityReportData,
    TestingReportData,
    PlanningReportData,
    SrsReportData,
    TraceabilityReportData,
    ValidationReportData,
    CompleteProjectReportData,
)

router = APIRouter(
    prefix="/api/projects/{project_id}/reports",
    tags=["Reports & Exports"]
)


def _sanitize_filename(name: str) -> str:
    """Sanitize project and report names for safe Content-Disposition headers."""
    clean = re.sub(r'[^a-zA-Z0-9_-]', '_', name.strip())
    return clean[:40] or "Project"


def _handle_format_response(
    report_type: str,
    data,
    format_type: str,
    project_name: str
) -> Response:
    """Helper to return PDF, JSON, or Markdown based on requested format."""
    safe_name = _sanitize_filename(project_name)

    if format_type.lower() == "pdf":
        pdf_bytes = report_service.generate_pdf(report_type, data)
        filename = f"IntelliDevX_{safe_name}_{report_type.capitalize()}.pdf"
        return Response(
            content=pdf_bytes,
            media_type="application/pdf",
            headers={
                "Content-Disposition": f'attachment; filename="{filename}"',
                "Access-Control-Expose-Headers": "Content-Disposition"
            }
        )
    elif format_type.lower() == "markdown":
        md_text = report_service.generate_markdown(report_type, data)
        filename = f"IntelliDevX_{safe_name}_{report_type.capitalize()}.md"
        return Response(
            content=md_text,
            media_type="text/markdown; charset=utf-8",
            headers={
                "Content-Disposition": f'attachment; filename="{filename}"',
                "Access-Control-Expose-Headers": "Content-Disposition"
            }
        )
    else:
        # Default JSON response
        return data


@router.get(
    "",
    response_model=ReportListResponse,
    summary="List available reports and readiness for a project"
)
def list_reports(
    project_id: UUID,
    db: Session = Depends(get_db)
):
    return report_service.list_reports(db, project_id)


@router.get(
    "/requirements",
    summary="Export Requirements Specification Report"
)
def get_requirements_report(
    project_id: UUID,
    format: str = Query("json", description="Export format: 'pdf', 'json', or 'markdown'"),
    db: Session = Depends(get_db)
):
    data = report_service.get_requirements_data(db, project_id)
    return _handle_format_response("requirements", data, format, data.metadata.project_name)


@router.get(
    "/quality",
    summary="Export Requirement Quality & ISO 25010 Report"
)
def get_quality_report(
    project_id: UUID,
    format: str = Query("json", description="Export format: 'pdf', 'json', or 'markdown'"),
    db: Session = Depends(get_db)
):
    data = report_service.get_quality_data(db, project_id)
    return _handle_format_response("quality", data, format, data.metadata.project_name)


@router.get(
    "/architecture",
    summary="Export Software Architecture Blueprint Report"
)
def get_architecture_report(
    project_id: UUID,
    format: str = Query("json", description="Export format: 'pdf', 'json', or 'markdown'"),
    db: Session = Depends(get_db)
):
    data = report_service.get_architecture_data(db, project_id)
    return _handle_format_response("architecture", data, format, data.metadata.project_name)


@router.get(
    "/database",
    summary="Export Relational Database Design & Schema Report"
)
def get_database_report(
    project_id: UUID,
    format: str = Query("json", description="Export format: 'pdf', 'json', or 'markdown'"),
    db: Session = Depends(get_db)
):
    data = report_service.get_database_data(db, project_id)
    return _handle_format_response("database", data, format, data.metadata.project_name)


@router.get(
    "/api",
    summary="Export RESTful API Specification Report"
)
def get_api_report(
    project_id: UUID,
    format: str = Query("json", description="Export format: 'pdf', 'json', or 'markdown'"),
    db: Session = Depends(get_db)
):
    data = report_service.get_api_data(db, project_id)
    return _handle_format_response("api", data, format, data.metadata.project_name)


@router.get(
    "/security",
    summary="Export Security Review & STRIDE Audit Report"
)
def get_security_report(
    project_id: UUID,
    format: str = Query("json", description="Export format: 'pdf', 'json', or 'markdown'"),
    db: Session = Depends(get_db)
):
    data = report_service.get_security_data(db, project_id)
    return _handle_format_response("security", data, format, data.metadata.project_name)


@router.get(
    "/testing",
    summary="Export Verification & QA Test Case Suite Report"
)
def get_testing_report(
    project_id: UUID,
    format: str = Query("json", description="Export format: 'pdf', 'json', or 'markdown'"),
    db: Session = Depends(get_db)
):
    data = report_service.get_testing_data(db, project_id)
    return _handle_format_response("testing", data, format, data.metadata.project_name)


@router.get(
    "/planning",
    summary="Export Agile Delivery Plan & Roadmap Report"
)
def get_planning_report(
    project_id: UUID,
    format: str = Query("json", description="Export format: 'pdf', 'json', or 'markdown'"),
    db: Session = Depends(get_db)
):
    data = report_service.get_planning_data(db, project_id)
    return _handle_format_response("planning", data, format, data.metadata.project_name)


@router.get(
    "/srs",
    summary="Export IEEE-830 Software Requirements Specification (SRS)"
)
def get_srs_report(
    project_id: UUID,
    format: str = Query("json", description="Export format: 'pdf', 'json', or 'markdown'"),
    db: Session = Depends(get_db)
):
    data = report_service.get_srs_data(db, project_id)
    return _handle_format_response("srs", data, format, data.metadata.project_name)


@router.get(
    "/traceability",
    summary="Export Requirements Traceability Matrix (RTM) Report"
)
def get_traceability_report(
    project_id: UUID,
    format: str = Query("json", description="Export format: 'pdf', 'json', or 'markdown'"),
    db: Session = Depends(get_db)
):
    data = report_service.get_traceability_data(db, project_id)
    return _handle_format_response("traceability", data, format, data.metadata.project_name)


@router.get(
    "/validation",
    summary="Export Cross-Artifact Validation & Defect Audit Report"
)
def get_validation_report(
    project_id: UUID,
    format: str = Query("json", description="Export format: 'pdf', 'json', or 'markdown'"),
    db: Session = Depends(get_db)
):
    data = report_service.get_validation_data(db, project_id)
    return _handle_format_response("validation", data, format, data.metadata.project_name)


@router.get(
    "/complete",
    summary="Export Complete IntelliDevX Project SDLC Report"
)
def get_complete_project_report(
    project_id: UUID,
    format: str = Query("json", description="Export format: 'pdf', 'json', or 'markdown'"),
    db: Session = Depends(get_db)
):
    data = report_service.get_complete_project_data(db, project_id)
    return _handle_format_response("complete", data, format, data.metadata.project_name)
