"""moteur de bulles : épisodes lettrés par MangaStudio, bêta par compte

Révision : 0012
Précédente : 0011
Créée le : 2026-11-28

Ajouts seulement : aucune donnée existante n'est modifiée. Les épisodes existants
restent en mode "ia" (le dessinateur pose le texte, comme avant).
"""
import sqlalchemy as sa
from alembic import op

revision = "0012"
down_revision = "0011"
branch_labels = None
depends_on = None


def upgrade() -> None:
    with op.batch_alter_table("users", schema=None) as batch_op:
        batch_op.add_column(sa.Column("beta_lettering", sa.Boolean(), nullable=False, server_default=sa.false()))
    with op.batch_alter_table("episodes", schema=None) as batch_op:
        batch_op.add_column(sa.Column("lettering", sa.String(length=10), nullable=False, server_default="ia"))
    with op.batch_alter_table("pages", schema=None) as batch_op:
        batch_op.add_column(sa.Column("art_path", sa.String(length=255), nullable=True))
        batch_op.add_column(sa.Column("layout", sa.JSON(), nullable=True))


def downgrade() -> None:
    with op.batch_alter_table("pages", schema=None) as batch_op:
        batch_op.drop_column("layout")
        batch_op.drop_column("art_path")
    with op.batch_alter_table("episodes", schema=None) as batch_op:
        batch_op.drop_column("lettering")
    with op.batch_alter_table("users", schema=None) as batch_op:
        batch_op.drop_column("beta_lettering")
