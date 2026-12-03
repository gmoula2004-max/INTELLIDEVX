"""Traceability matrix and cross artifact validation tables: requirement_trace_links, cross_artifact_validation_records

Revision ID: 010_traceability_matrix
Revises: 009_test_cases
Create Date: 2026-09-11 15:25:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

# revision identifiers, used by Alembic.
revision: str = '010_traceability_matrix'
down_revision: Union[str, None] = '009_test_cases'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # 1. Create requirement_trace_links table
    op.create_table(
        'requirement_trace_links',
        sa.Column('id', postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column('project_id', postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column('source_artifact_type', sa.String(length=50), nullable=False, server_default='requirement'),
        sa.Column('source_artifact_id', sa.String(length=100), nullable=False),
        sa.Column('source_artifact_name', sa.String(length=255), nullable=True),
        sa.Column('target_artifact_type', sa.String(length=50), nullable=False),
        sa.Column('target_artifact_id', sa.String(length=100), nullable=False),
        sa.Column('target_artifact_name', sa.String(length=255), nullable=True),
        sa.Column('relationship_type', sa.String(length=50), nullable=False, server_default='implements'),
        sa.Column('similarity_score', sa.Float(), nullable=False, server_default='0.0'),
        sa.Column('evidence', sa.Text(), nullable=True),
        sa.Column('validation_status', sa.String(length=20), nullable=False, server_default='VALID'),
        sa.Column('created_at', sa.DateTime(timezone=True), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(['project_id'], ['projects.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('project_id', 'source_artifact_type', 'source_artifact_id', 'target_artifact_type', 'target_artifact_id', name='uq_project_trace_link')
    )
    op.create_index(op.f('ix_requirement_trace_links_id'), 'requirement_trace_links', ['id'], unique=False)
    op.create_index(op.f('ix_requirement_trace_links_project_id'), 'requirement_trace_links', ['project_id'], unique=False)
    op.create_index(op.f('ix_requirement_trace_links_source_type'), 'requirement_trace_links', ['source_artifact_type'], unique=False)
    op.create_index(op.f('ix_requirement_trace_links_source_id'), 'requirement_trace_links', ['source_artifact_id'], unique=False)
    op.create_index(op.f('ix_requirement_trace_links_target_type'), 'requirement_trace_links', ['target_artifact_type'], unique=False)
    op.create_index(op.f('ix_requirement_trace_links_target_id'), 'requirement_trace_links', ['target_artifact_id'], unique=False)
    op.create_index(op.f('ix_requirement_trace_links_validation_status'), 'requirement_trace_links', ['validation_status'], unique=False)

    # 2. Create cross_artifact_validation_records table
    op.create_table(
        'cross_artifact_validation_records',
        sa.Column('id', postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column('project_id', postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column('rule_id', sa.String(length=50), nullable=False),
        sa.Column('rule_name', sa.String(length=100), nullable=False),
        sa.Column('source_artifact_type', sa.String(length=50), nullable=False),
        sa.Column('source_artifact_id', sa.String(length=100), nullable=False),
        sa.Column('target_artifact_type', sa.String(length=50), nullable=True),
        sa.Column('target_artifact_id', sa.String(length=100), nullable=True),
        sa.Column('status', sa.String(length=20), nullable=False),
        sa.Column('reason', sa.Text(), nullable=False),
        sa.Column('evidence', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(['project_id'], ['projects.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index(op.f('ix_cross_artifact_validation_records_id'), 'cross_artifact_validation_records', ['id'], unique=False)
    op.create_index(op.f('ix_cross_artifact_validation_records_project_id'), 'cross_artifact_validation_records', ['project_id'], unique=False)
    op.create_index(op.f('ix_cross_artifact_validation_records_rule_id'), 'cross_artifact_validation_records', ['rule_id'], unique=False)
    op.create_index(op.f('ix_cross_artifact_validation_records_status'), 'cross_artifact_validation_records', ['status'], unique=False)


def downgrade() -> None:
    # 1. Drop cross_artifact_validation_records
    op.drop_index(op.f('ix_cross_artifact_validation_records_status'), table_name='cross_artifact_validation_records')
    op.drop_index(op.f('ix_cross_artifact_validation_records_rule_id'), table_name='cross_artifact_validation_records')
    op.drop_index(op.f('ix_cross_artifact_validation_records_project_id'), table_name='cross_artifact_validation_records')
    op.drop_index(op.f('ix_cross_artifact_validation_records_id'), table_name='cross_artifact_validation_records')
    op.drop_table('cross_artifact_validation_records')

    # 2. Drop requirement_trace_links
    op.drop_index(op.f('ix_requirement_trace_links_validation_status'), table_name='requirement_trace_links')
    op.drop_index(op.f('ix_requirement_trace_links_target_id'), table_name='requirement_trace_links')
    op.drop_index(op.f('ix_requirement_trace_links_target_type'), table_name='requirement_trace_links')
    op.drop_index(op.f('ix_requirement_trace_links_source_id'), table_name='requirement_trace_links')
    op.drop_index(op.f('ix_requirement_trace_links_source_type'), table_name='requirement_trace_links')
    op.drop_index(op.f('ix_requirement_trace_links_project_id'), table_name='requirement_trace_links')
    op.drop_index(op.f('ix_requirement_trace_links_id'), table_name='requirement_trace_links')
    op.drop_table('requirement_trace_links')
