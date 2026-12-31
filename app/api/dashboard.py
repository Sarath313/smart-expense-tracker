
from datetime import date
from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from sqlalchemy import func

from app.database import get_db
from app.models.income import Income
from app.models.expense import Expense
from app.models.category import Category
from app.models.user import User
from app.api.dependencies import get_current_user

router = APIRouter(
    prefix="/dashboard",
    tags=["Dashboard"]
)


@router.get("/summary")
def get_dashboard_summary(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    total_income = (
        db.query(func.coalesce(func.sum(Income.amount), 0))
        .filter(Income.user_id == current_user.id)
        .scalar()
    )

    total_expenses = (
        db.query(func.coalesce(func.sum(Expense.amount), 0))
        .filter(Expense.user_id == current_user.id)
        .scalar()
    )

    return {
        "total_income": total_income,
        "total_expenses": total_expenses,
        "balance": total_income - total_expenses
    }


@router.get("/monthly")
def get_monthly_summary(
    year: int | None = Query(default=None, ge=2000, le=2100),
    month: int | None = Query(default=None, ge=1, le=12),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    today = date.today()

    selected_year = year if year is not None else today.year
    selected_month = month if month is not None else today.month

    start_date = date(selected_year, selected_month, 1)

    if selected_month == 12:
        end_date = date(selected_year + 1, 1, 1)
    else:
        end_date = date(selected_year, selected_month + 1, 1)

    monthly_income = (
        db.query(func.coalesce(func.sum(Income.amount), 0))
        .filter(
            Income.user_id == current_user.id,
            Income.income_date >= start_date,
            Income.income_date < end_date
        )
        .scalar()
    )

    monthly_expenses = (
        db.query(func.coalesce(func.sum(Expense.amount), 0))
        .filter(
            Expense.user_id == current_user.id,
            Expense.expense_date >= start_date,
            Expense.expense_date < end_date
        )
        .scalar()
    )

    return {
        "year": selected_year,
        "month": selected_month,
        "monthly_income": monthly_income,
        "monthly_expenses": monthly_expenses,
        "monthly_balance": monthly_income - monthly_expenses
    }


@router.get("/expense-breakdown")
def get_expense_breakdown(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    results = (
        db.query(
            Category.id.label("category_id"),
            Category.name.label("category_name"),
            func.sum(Expense.amount).label("total_amount")
        )
        .join(Expense, Expense.category_id == Category.id)
        .filter(Expense.user_id == current_user.id)
        .group_by(Category.id, Category.name)
        .order_by(func.sum(Expense.amount).desc())
        .all()
    )

    return {
        "expense_breakdown": [
            {
                "category_id": row.category_id,
                "category_name": row.category_name,
                "total_amount": row.total_amount
            }
            for row in results
        ]
    }


@router.get("/recent-transactions")
def get_recent_transactions(
    limit: int = Query(default=10, ge=1, le=100),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    expenses = (
        db.query(Expense)
        .filter(Expense.user_id == current_user.id)
        .all()
    )

    incomes = (
        db.query(Income)
        .filter(Income.user_id == current_user.id)
        .all()
    )

    transactions = []

    for expense in expenses:
        transactions.append({
            "id": expense.id,
            "type": "expense",
            "title": expense.title,
            "amount": expense.amount,
            "date": expense.expense_date
        })

    for income in incomes:
        transactions.append({
            "id": income.id,
            "type": "income",
            "title": income.title,
            "amount": income.amount,
            "date": income.income_date
        })

    transactions.sort(
        key=lambda transaction: transaction["date"],
        reverse=True
    )

    return {
        "recent_transactions": transactions[:limit]
    }


