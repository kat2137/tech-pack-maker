import sqlalchemy as sa
import sqlmodel
from alembic import op

revision = 'bce27ae8b91b'
down_revision = '5c0e8f2b9a14'
branch_labels = None
depends_on = None


def upgrade() -> None:
    with op.batch_alter_table('knowledge', schema=None) as batch_op:
        batch_op.add_column(sa.Column('subtype', sqlmodel.sql.sqltypes.AutoString(), nullable=True))
        batch_op.add_column(sa.Column('gender', sa.Enum('WOMENSWEAR', 'MENSWEAR', 'UNISEX', name='gender'), nullable=True))

    with op.batch_alter_table('style', schema=None) as batch_op:
        batch_op.add_column(sa.Column('subtype', sqlmodel.sql.sqltypes.AutoString(), nullable=False, server_default=''))
        batch_op.add_column(sa.Column('gender', sa.Enum('WOMENSWEAR', 'MENSWEAR', 'UNISEX', name='gender'), nullable=True))



def downgrade() -> None:
    with op.batch_alter_table('style', schema=None) as batch_op:
        batch_op.drop_column('gender')
        batch_op.drop_column('subtype')

    with op.batch_alter_table('knowledge', schema=None) as batch_op:
        batch_op.drop_column('gender')
        batch_op.drop_column('subtype')

