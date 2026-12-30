from sqlalchemy import String, Boolean, ForeignKey, DateTime
from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy.sql import func

from app.database import Base


class Category(Base):

    __tablename__ = "categories"

    # Primary Key
    id: Mapped[int] = mapped_column(
        primary_key=True,
        index=True
    )

    # Category Information
    name: Mapped[str] = mapped_column(
        String(100),
        nullable=False
    )

    category_type: Mapped[str] = mapped_column(
        String(20),
        nullable=False
    )

    # Default or Custom Category
    is_default: Mapped[bool] = mapped_column(
        Boolean,
        default=False
    )

    # User Reference
    user_id: Mapped[int | None] = mapped_column(
        ForeignKey("users.id"),
        nullable=True
    )

    # Timestamp
    created_at: Mapped[DateTime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now()
    )

    # Relationships
    user = relationship(
        "User",
        back_populates="categories"
    )

    expenses = relationship(
        "Expense",
        back_populates="category"
    )

    incomes = relationship(
        "Income",
        back_populates="category"
    )