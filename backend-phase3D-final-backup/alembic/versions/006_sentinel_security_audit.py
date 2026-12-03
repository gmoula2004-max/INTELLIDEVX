"""Sentinel security audit additions: security_audits table

Revision ID: 006_sentinel_security_audit
Revises: 005_flux_api_specification
Create Date: 2026-09-10 12:45:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

# revision identifiers, used by Alembic.
revision: str = '006_sentinel_security_audit'
down_revision: Union[str, None] = '005_flux_api_specification'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        'security_audits',
        sa.Column('id', postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column('project_id', postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column('security_score', sa.Float(), nullable=False),
        sa.Column('risk_level', sa.String(length=30), nullable=False),
        sa.Column('threat_model', postgresql.JSONB(astext_type=sa.Text()), nullable=False),
        sa.Column('authentication_review', postgresql.JSONB(astext_type=sa.Text()), nullable=False),
        sa.Column('authorization_review', postgresql.JSONB(astext_type=sa.Text()), nullable=False),
        sa.Column('api_security_findings', postgresql.JSONB(astext_type=sa.Text()), nullable=False),
        sa.Column('database_security_findings', postgresql.JSONB(astext_type=sa.Text()), nullable=False),
        sa.Column('data_protection_findings', postgresql.JSONB(astext_type=sa.Text()), nullable=False),
        sa.Column('vulnerabilities', postgresql.JSONB(astext_type=sa.Text()), nullable=False),
        sa.Column('recommendations', postgresql.JSONB(astext_type=sa.Text()), nullable=False),
        sa.Column('compliance_considerations', postgresql.JSONB(astext_type=sa.Text()), nullable=False),
        sa.Column('security_summary', sa.Text(), nullable=False),
        sa.Column('created_at', sa.DateTime(timezone=True), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(['project_id'], ['projects.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('project_id')
    )
    op.create_index(op.f('ix_security_audits_id'), 'security_audits', ['id'], unique=False)
    op.create_index(op.f('ix_security_audits_project_id'), 'security_audits', ['project_id'], unique=False)


def downgrade() -> None:
    op.drop_index(op.f('ix_security_audits_project_id'), table_name='security_audits')
    op.drop_index(op.f('ix_security_audits_id'), table_name='security_audits')
    op.drop_table('security_audits')
