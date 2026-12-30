
from datetime import date, datetime
from decimal import Decimal

from pydantic import BaseModel, Field, ConfigDict


# Create Expense Schema
class ExpenseCreate(BaseModel):

    title: str = Field(
        ...,
        min_length=2,
        max_length=150
    )

    amount: Decimal = Field(
        ...,
        gt=0,
        max_digits=10,
        decimal_places=2
    )

    description: str | None = None

    expense_date: date

    payment_method: str | None = Field(
        default=None,
        max_length=50
    )

    category_id: int


# Update Expense Schema
class ExpenseUpdate(BaseModel):

    title: str | None = Field(
        default=None,
        min_length=2,
        max_length=150
    )

    amount: Decimal | None = Field(
        default=None,
        gt=0,
        max_digits=10,
        decimal_places=2
    )

    description: str | None = None

    expense_date: date | None = None

    payment_method: str | None = Field(
        default=None,
        max_length=50
    )

    category_id: int | None = None


# Expense Response Schema
class ExpenseResponse(BaseModel):

    id: int
    title: str
    amount: Decimal
    description: str | None
    expense_date: date
    payment_method: str | None
    user_id: int
    category_id: int
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)
