
from datetime import date, datetime
from decimal import Decimal

from sqlalchemy import (
    String,
    ForeignKey,
    Date,
    DateTime,
    Numeric,
    Text,
    CheckConstraint,
    Index
)

from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy.sql import func

from app.database import Base


class Expense(Base):

    __tablename__ = "expenses"

    __table_args__ = (
        CheckConstraint(
            "amount > 0",
            name="check_expense_amount_positive"
        ),

        # Composite index for user-specific date queries
        Index(
            "ix_expenses_user_date",
            "user_id",
            "expense_date"
        ),

        # Index for category filtering
        Index(
            "ix_expenses_category_id",
            "category_id"
        ),
    )

    # Primary Key
    id: Mapped[int] = mapped_column(
        primary_key=True
    )

    # Expense Information
    title: Mapped[str] = mapped_column(
        String(150),
        nullable=False
    )

    amount: Mapped[Decimal] = mapped_column(
        Numeric(10, 2),
        nullable=False
    )

    description: Mapped[str | None] = mapped_column(
        Text,
        nullable=True
    )

    expense_date: Mapped[date] = mapped_column(
        Date,
        nullable=False
    )

    payment_method: Mapped[str | None] = mapped_column(
        String(50),
        nullable=True
    )

    # Foreign Keys
    user_id: Mapped[int] = mapped_column(
        ForeignKey("users.id"),
        nullable=False
    )

    category_id: Mapped[int] = mapped_column(
        ForeignKey("categories.id"),
        nullable=False
    )

    # Timestamp
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now()
    )

    # Relationships
    user = relationship(
        "User",
        back_populates="expenses"
    )

    category = relationship(
        "Category",
        back_populates="expenses"
    )
