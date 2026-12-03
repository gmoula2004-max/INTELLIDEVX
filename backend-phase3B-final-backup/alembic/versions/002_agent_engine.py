"""Agent engine additions: suggested_rewrite and agent_activities table

Revision ID: 002_agent_engine
Revises: 001_initial_schema
Create Date: 2026-09-09 20:45:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

# revision identifiers, used by Alembic.
revision: str = '002_agent_engine'
down_revision: Union[str, None] = '001_initial_schema'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # 1. Add suggested_rewrite column to quality_analyses table
    op.add_column('quality_analyses', sa.Column('suggested_rewrite', sa.Text(), nullable=True))

    # 2. Create agent_activities table
    op.create_table(
        'agent_activities',
        sa.Column('id', postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column('project_id', postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column('agent_name', sa.String(length=50), nullable=False),
        sa.Column('task', sa.String(length=255), nullable=False),
        sa.Column('status', sa.String(length=50), server_default='completed', nullable=False),
        sa.Column('input_data', postgresql.JSONB(astext_type=sa.Text()), nullable=True),
        sa.Column('output_data', postgresql.JSONB(astext_type=sa.Text()), nullable=True),
        sa.Column('start_time', sa.DateTime(timezone=True), nullable=False),
        sa.Column('end_time', sa.DateTime(timezone=True), nullable=True),
        sa.Column('duration_ms', sa.Numeric(precision=10, scale=2), nullable=True),
        sa.Column('model', sa.String(length=100), nullable=True),
        sa.Column('source', sa.String(length=50), server_default='real_llm', nullable=False),
        sa.Column('confidence', sa.Numeric(precision=5, scale=2), nullable=True),
        sa.Column('error', sa.Text(), nullable=True),
        sa.Column('workflow_run_id', sa.String(length=100), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(['project_id'], ['projects.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index(op.f('ix_agent_activities_id'), 'agent_activities', ['id'], unique=False)
    op.create_index(op.f('ix_agent_activities_project_id'), 'agent_activities', ['project_id'], unique=False)
    op.create_index(op.f('ix_agent_activities_agent_name'), 'agent_activities', ['agent_name'], unique=False)


def downgrade() -> None:
    op.drop_index(op.f('ix_agent_activities_agent_name'), table_name='agent_activities')
    op.drop_index(op.f('ix_agent_activities_project_id'), table_name='agent_activities')
    op.drop_index(op.f('ix_agent_activities_id'), table_name='agent_activities')
    op.drop_table('agent_activities')

    op.drop_column('quality_analyses', 'suggested_rewrite')
