"""Nova database schema additions: database_schemas table

Revision ID: 004_nova_database_schema
Revises: 003_atlas_architecture
Create Date: 2026-09-10 10:35:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

# revision identifiers, used by Alembic.
revision: str = '004_nova_database_schema'
down_revision: Union[str, None] = '003_atlas_architecture'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        'database_schemas',
        sa.Column('id', postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column('project_id', postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column('database_type', sa.String(length=50), nullable=False),
        sa.Column('tables', postgresql.JSONB(astext_type=sa.Text()), nullable=False),
        sa.Column('relationships', postgresql.JSONB(astext_type=sa.Text()), nullable=False),
        sa.Column('indexes', postgresql.JSONB(astext_type=sa.Text()), nullable=False),
        sa.Column('constraints', postgresql.JSONB(astext_type=sa.Text()), nullable=False),
        sa.Column('normalization_notes', postgresql.JSONB(astext_type=sa.Text()), nullable=False),
        sa.Column('schema_summary', sa.Text(), nullable=False),
        sa.Column('created_at', sa.DateTime(timezone=True), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(['project_id'], ['projects.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('project_id')
    )
    op.create_index(op.f('ix_database_schemas_id'), 'database_schemas', ['id'], unique=False)
    op.create_index(op.f('ix_database_schemas_project_id'), 'database_schemas', ['project_id'], unique=False)


def downgrade() -> None:
    op.drop_index(op.f('ix_database_schemas_project_id'), table_name='database_schemas')
    op.drop_index(op.f('ix_database_schemas_id'), table_name='database_schemas')
    op.drop_table('database_schemas')
