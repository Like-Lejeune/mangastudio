"""traductions en un clic : état des traductions de chaque épisode

Révision : 0013
Précédente : 0012
Créée le : 2026-11-28

Ajout seulement. Les textes et images traduits sont rangés dans pages.layout (colonne de la 0012).
"""
import sqlalchemy as sa
from alembic import op

revision = "0013"
down_revision = "0012"
branch_labels = None
depends_on = None


def upgrade() -> None:
    with op.batch_alter_table("episodes", schema=None) as batch_op:
        batch_op.add_column(sa.Column("translations", sa.JSON(), nullable=True))


def downgrade() -> None:
    with op.batch_alter_table("episodes", schema=None) as batch_op:
        batch_op.drop_column("translations")
