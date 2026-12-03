"""Orion project plan additions: project_plans table

Revision ID: 007_orion_project_plan
Revises: 006_sentinel_security_audit
Create Date: 2026-09-10 13:05:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

# revision identifiers, used by Alembic.
revision: str = '007_orion_project_plan'
down_revision: Union[str, None] = '006_sentinel_security_audit'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        'project_plans',
        sa.Column('id', postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column('project_id', postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column('methodology', sa.String(length=50), nullable=False),
        sa.Column('roadmap_summary', sa.Text(), nullable=False),
        sa.Column('project_duration', sa.String(length=100), nullable=False),
        sa.Column('team_size', sa.Integer(), nullable=False),
        sa.Column('team_roles', postgresql.JSONB(astext_type=sa.Text()), nullable=False),
        sa.Column('milestones', postgresql.JSONB(astext_type=sa.Text()), nullable=False),
        sa.Column('epics', postgresql.JSONB(astext_type=sa.Text()), nullable=False),
        sa.Column('work_breakdown_structure', postgresql.JSONB(astext_type=sa.Text()), nullable=False),
        sa.Column('sprints', postgresql.JSONB(astext_type=sa.Text()), nullable=False),
        sa.Column('dependencies', postgresql.JSONB(astext_type=sa.Text()), nullable=False),
        sa.Column('risks', postgresql.JSONB(astext_type=sa.Text()), nullable=False),
        sa.Column('assumptions', postgresql.JSONB(astext_type=sa.Text()), nullable=False),
        sa.Column('delivery_metrics', postgresql.JSONB(astext_type=sa.Text()), nullable=False),
        sa.Column('project_summary', sa.Text(), nullable=False),
        sa.Column('created_at', sa.DateTime(timezone=True), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(['project_id'], ['projects.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('project_id')
    )
    op.create_index(op.f('ix_project_plans_id'), 'project_plans', ['id'], unique=False)
    op.create_index(op.f('ix_project_plans_project_id'), 'project_plans', ['project_id'], unique=False)


def downgrade() -> None:
    op.drop_index(op.f('ix_project_plans_project_id'), table_name='project_plans')
    op.drop_index(op.f('ix_project_plans_id'), table_name='project_plans')
    op.drop_table('project_plans')
