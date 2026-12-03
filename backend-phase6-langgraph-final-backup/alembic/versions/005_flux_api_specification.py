"""Flux API specification additions: api_specifications table

Revision ID: 005_flux_api_specification
Revises: 004_nova_database_schema
Create Date: 2026-09-10 10:55:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

# revision identifiers, used by Alembic.
revision: str = '005_flux_api_specification'
down_revision: Union[str, None] = '004_nova_database_schema'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        'api_specifications',
        sa.Column('id', postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column('project_id', postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column('api_style', sa.String(length=50), nullable=False),
        sa.Column('base_path', sa.String(length=255), nullable=False),
        sa.Column('version', sa.String(length=50), nullable=False),
        sa.Column('authentication', postgresql.JSONB(astext_type=sa.Text()), nullable=False),
        sa.Column('authorization', postgresql.JSONB(astext_type=sa.Text()), nullable=False),
        sa.Column('endpoints', postgresql.JSONB(astext_type=sa.Text()), nullable=False),
        sa.Column('request_schemas', postgresql.JSONB(astext_type=sa.Text()), nullable=False),
        sa.Column('response_schemas', postgresql.JSONB(astext_type=sa.Text()), nullable=False),
        sa.Column('error_responses', postgresql.JSONB(astext_type=sa.Text()), nullable=False),
        sa.Column('security_considerations', postgresql.JSONB(astext_type=sa.Text()), nullable=False),
        sa.Column('api_summary', sa.Text(), nullable=False),
        sa.Column('created_at', sa.DateTime(timezone=True), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(['project_id'], ['projects.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('project_id')
    )
    op.create_index(op.f('ix_api_specifications_id'), 'api_specifications', ['id'], unique=False)
    op.create_index(op.f('ix_api_specifications_project_id'), 'api_specifications', ['project_id'], unique=False)


def downgrade() -> None:
    op.drop_index(op.f('ix_api_specifications_project_id'), table_name='api_specifications')
    op.drop_index(op.f('ix_api_specifications_id'), table_name='api_specifications')
    op.drop_table('api_specifications')
