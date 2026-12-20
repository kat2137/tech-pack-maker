from alembic import op

revision = '5c0e8f2b9a14'
down_revision = '7942bee37973'
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.execute(
        """
        UPDATE asset SET original_name = (
            SELECT drawing.title || '.png' FROM drawing WHERE drawing.asset_id = asset.id
        ) WHERE id IN (SELECT asset_id FROM drawing)
        """
    )


def downgrade() -> None:
    pass
