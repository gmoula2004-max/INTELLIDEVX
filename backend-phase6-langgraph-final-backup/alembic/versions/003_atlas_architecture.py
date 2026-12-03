"""Atlas architecture additions: architectures table

Revision ID: 003_atlas_architecture
Revises: 002_agent_engine
Create Date: 2026-09-10 10:25:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

# revision identifiers, used by Alembic.
revision: str = '003_atlas_architecture'
down_revision: Union[str, None] = '002_agent_engine'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        'architectures',
        sa.Column('id', postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column('project_id', postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column('architecture_style', sa.String(length=100), nullable=False),
        sa.Column('architecture_pattern', sa.String(length=100), nullable=False),
        sa.Column('components', postgresql.JSONB(astext_type=sa.Text()), nullable=False),
        sa.Column('services', postgresql.JSONB(astext_type=sa.Text()), nullable=False),
        sa.Column('frontend', postgresql.JSONB(astext_type=sa.Text()), nullable=False),
        sa.Column('backend', postgresql.JSONB(astext_type=sa.Text()), nullable=False),
        sa.Column('database', postgresql.JSONB(astext_type=sa.Text()), nullable=False),
        sa.Column('external_integrations', postgresql.JSONB(astext_type=sa.Text()), nullable=False),
        sa.Column('technology_recommendations', postgresql.JSONB(astext_type=sa.Text()), nullable=False),
        sa.Column('security_considerations', postgresql.JSONB(astext_type=sa.Text()), nullable=False),
        sa.Column('scalability_considerations', postgresql.JSONB(astext_type=sa.Text()), nullable=False),
        sa.Column('data_flow', postgresql.JSONB(astext_type=sa.Text()), nullable=False),
        sa.Column('architecture_summary', sa.Text(), nullable=False),
        sa.Column('created_at', sa.DateTime(timezone=True), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(['project_id'], ['projects.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('project_id')
    )
    op.create_index(op.f('ix_architectures_id'), 'architectures', ['id'], unique=False)
    op.create_index(op.f('ix_architectures_project_id'), 'architectures', ['project_id'], unique=False)


def downgrade() -> None:
    op.drop_index(op.f('ix_architectures_project_id'), table_name='architectures')
    op.drop_index(op.f('ix_architectures_id'), table_name='architectures')
    op.drop_table('architectures')
