"""Scribe SRS documentation additions: srs_documents table

Revision ID: 008_scribe_srs_document
Revises: 007_orion_project_plan
Create Date: 2026-09-10 13:25:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

# revision identifiers, used by Alembic.
revision: str = '008_scribe_srs_document'
down_revision: Union[str, None] = '007_orion_project_plan'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        'srs_documents',
        sa.Column('id', postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column('project_id', postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column('document_title', sa.String(length=255), nullable=False),
        sa.Column('document_version', sa.String(length=50), nullable=False, server_default='1.0.0'),
        sa.Column('document_status', sa.String(length=50), nullable=False, server_default='draft'),
        sa.Column('executive_summary', sa.Text(), nullable=False),
        sa.Column('sections', postgresql.JSONB(astext_type=sa.Text()), nullable=False),
        sa.Column('functional_requirements', postgresql.JSONB(astext_type=sa.Text()), nullable=False),
        sa.Column('non_functional_requirements', postgresql.JSONB(astext_type=sa.Text()), nullable=False),
        sa.Column('stakeholder_summary', postgresql.JSONB(astext_type=sa.Text()), nullable=False),
        sa.Column('architecture_summary', postgresql.JSONB(astext_type=sa.Text()), nullable=False),
        sa.Column('database_summary', postgresql.JSONB(astext_type=sa.Text()), nullable=False),
        sa.Column('api_summary', postgresql.JSONB(astext_type=sa.Text()), nullable=False),
        sa.Column('security_summary', postgresql.JSONB(astext_type=sa.Text()), nullable=False),
        sa.Column('project_plan_summary', postgresql.JSONB(astext_type=sa.Text()), nullable=False),
        sa.Column('requirement_traceability', postgresql.JSONB(astext_type=sa.Text()), nullable=False),
        sa.Column('assumptions', postgresql.JSONB(astext_type=sa.Text()), nullable=False),
        sa.Column('glossary', postgresql.JSONB(astext_type=sa.Text()), nullable=False),
        sa.Column('references', postgresql.JSONB(astext_type=sa.Text()), nullable=False),
        sa.Column('document_markdown', sa.Text(), nullable=False),
        sa.Column('created_at', sa.DateTime(timezone=True), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(['project_id'], ['projects.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('project_id')
    )
    op.create_index(op.f('ix_srs_documents_id'), 'srs_documents', ['id'], unique=False)
    op.create_index(op.f('ix_srs_documents_project_id'), 'srs_documents', ['project_id'], unique=False)


def downgrade() -> None:
    op.drop_index(op.f('ix_srs_documents_project_id'), table_name='srs_documents')
    op.drop_index(op.f('ix_srs_documents_id'), table_name='srs_documents')
    op.drop_table('srs_documents')
