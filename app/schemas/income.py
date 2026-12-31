
from datetime import date, datetime
from decimal import Decimal

from pydantic import BaseModel, Field, ConfigDict


# Create Income Schema
class IncomeCreate(BaseModel):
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
    income_date: date

    income_source: str | None = Field(
        default=None,
        max_length=100
    )

    category_id: int


# Update Income Schema
class IncomeUpdate(BaseModel):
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
    income_date: date | None = None

    income_source: str | None = Field(
        default=None,
        max_length=100
    )

    category_id: int | None = None


# Nested Category Response Schema
class IncomeCategoryResponse(BaseModel):
    id: int
    name: str

    model_config = ConfigDict(from_attributes=True)


# Income Response Schema
class IncomeResponse(BaseModel):
    id: int
    title: str
    amount: Decimal
    description: str | None
    income_date: date
    income_source: str | None
    user_id: int
    category_id: int
    category: IncomeCategoryResponse
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)

