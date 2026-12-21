"""espace classe : classes, comptes élèves, modèles pédagogiques

Révision : 0014
Précédente : 0013
Créée le : 2026-12-20

Ajouts seulement : les comptes existants deviennent des comptes « user », les séries existantes
restent des histoires libres (template vide).
"""
import sqlalchemy as sa
from alembic import op

revision = "0014"
down_revision = "0013"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "classrooms",
        sa.Column("id", sa.String(length=32), primary_key=True),
        sa.Column("owner_id", sa.String(length=32), sa.ForeignKey("users.id", ondelete="CASCADE"), nullable=False),
        sa.Column("name", sa.String(length=80), nullable=False),
        sa.Column("school", sa.String(length=120), nullable=False, server_default=""),
        sa.Column("code", sa.String(length=8), nullable=False),
        sa.Column("consent_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("archived", sa.Boolean(), nullable=False, server_default=sa.false()),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
    )
    op.create_index("ix_classrooms_owner_id", "classrooms", ["owner_id"])
    op.create_index("ix_classrooms_code", "classrooms", ["code"], unique=True)
    with op.batch_alter_table("users", schema=None) as batch_op:
        batch_op.add_column(sa.Column("role", sa.String(length=10), nullable=False, server_default="user"))
        batch_op.add_column(sa.Column("classroom_id", sa.String(length=32), nullable=True))
        batch_op.create_index("ix_users_classroom_id", ["classroom_id"])
        batch_op.create_foreign_key("fk_users_classroom_id", "classrooms", ["classroom_id"], ["id"], ondelete="SET NULL")
    with op.batch_alter_table("series", schema=None) as batch_op:
        batch_op.add_column(sa.Column("template", sa.String(length=20), nullable=False, server_default=""))


def downgrade() -> None:
    with op.batch_alter_table("series", schema=None) as batch_op:
        batch_op.drop_column("template")
    with op.batch_alter_table("users", schema=None) as batch_op:
        batch_op.drop_constraint("fk_users_classroom_id", type_="foreignkey")
        batch_op.drop_index("ix_users_classroom_id")
        batch_op.drop_column("classroom_id")
        batch_op.drop_column("role")
    op.drop_index("ix_classrooms_code", table_name="classrooms")
    op.drop_index("ix_classrooms_owner_id", table_name="classrooms")
    op.drop_table("classrooms")
