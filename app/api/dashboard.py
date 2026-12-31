
from datetime import date

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from sqlalchemy import func

from app.database import get_db
from app.models.income import Income
from app.models.expense import Expense
from app.models.category import Category
from app.models.user import User

from app.schemas.common import APIResponse
from app.api.dependencies import get_current_user


router = APIRouter(
    prefix="/dashboard",
    tags=["Dashboard"]
)


# ==========================================
# DASHBOARD SUMMARY
# ==========================================

@router.get(
    "/summary",
    response_model=APIResponse[dict]
)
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

    total_income_count = (
        db.query(func.count(Income.id))
        .filter(Income.user_id == current_user.id)
        .scalar()
    )

    total_expense_count = (
        db.query(func.count(Expense.id))
        .filter(Expense.user_id == current_user.id)
        .scalar()
    )

    average_expense = (
        db.query(func.coalesce(func.avg(Expense.amount), 0))
        .filter(Expense.user_id == current_user.id)
        .scalar()
    )

    total_transactions = (
        total_income_count + total_expense_count
    )

    return APIResponse(
        success=True,
        message="Dashboard summary retrieved successfully",
        data={
            "total_income": total_income,
            "total_expenses": total_expenses,
            "balance": total_income - total_expenses,
            "total_income_count": total_income_count,
            "total_expense_count": total_expense_count,
            "total_transactions": total_transactions,
            "average_expense": average_expense
        }
    )


# ==========================================
# MONTHLY FINANCIAL SUMMARY
# ==========================================

@router.get(
    "/monthly",
    response_model=APIResponse[dict]
)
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

    return APIResponse(
        success=True,
        message="Monthly financial summary retrieved successfully",
        data={
            "year": selected_year,
            "month": selected_month,
            "monthly_income": monthly_income,
            "monthly_expenses": monthly_expenses,
            "monthly_balance": monthly_income - monthly_expenses
        }
    )


# ==========================================
# MONTHLY INCOME VS EXPENSE TRENDS
# ==========================================

@router.get(
    "/monthly-trends",
    response_model=APIResponse[dict]
)
def get_monthly_trends(
    months: int = Query(default=6, ge=1, le=12),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):

    today = date.today()

    # Calculate the first month in the requested period
    start_year = today.year
    start_month = today.month - months + 1

    while start_month <= 0:
        start_month += 12
        start_year -= 1

    monthly_trends = []

    selected_year = start_year
    selected_month = start_month

    for _ in range(months):

        month_start = date(
            selected_year,
            selected_month,
            1
        )

        if selected_month == 12:
            month_end = date(
                selected_year + 1,
                1,
                1
            )
        else:
            month_end = date(
                selected_year,
                selected_month + 1,
                1
            )

        # Calculate income for this month
        monthly_income = (
            db.query(
                func.coalesce(func.sum(Income.amount), 0)
            )
            .filter(
                Income.user_id == current_user.id,
                Income.income_date >= month_start,
                Income.income_date < month_end
            )
            .scalar()
        )

        # Calculate expenses for this month
        monthly_expenses = (
            db.query(
                func.coalesce(func.sum(Expense.amount), 0)
            )
            .filter(
                Expense.user_id == current_user.id,
                Expense.expense_date >= month_start,
                Expense.expense_date < month_end
            )
            .scalar()
        )

        monthly_trends.append({
            "year": selected_year,
            "month": selected_month,
            "income": monthly_income,
            "expenses": monthly_expenses,
            "balance": monthly_income - monthly_expenses
        })

        # Move to the next month
        if selected_month == 12:
            selected_month = 1
            selected_year += 1
        else:
            selected_month += 1

    return APIResponse(
        success=True,
        message="Monthly financial trends retrieved successfully",
        data={
            "period_months": months,
            "monthly_trends": monthly_trends
        }
    )


# ==========================================
# EXPENSE CATEGORY BREAKDOWN
# ==========================================

@router.get(
    "/expense-breakdown",
    response_model=APIResponse[dict]
)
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
        .filter(
            Expense.user_id == current_user.id
        )
        .group_by(
            Category.id,
            Category.name
        )
        .order_by(
            func.sum(Expense.amount).desc()
        )
        .all()
    )

    expense_breakdown = [
        {
            "category_id": row.category_id,
            "category_name": row.category_name,
            "total_amount": row.total_amount
        }
        for row in results
    ]

    return APIResponse(
        success=True,
        message="Expense breakdown retrieved successfully",
        data={
            "expense_breakdown": expense_breakdown
        }
    )


# ==========================================
# RECENT TRANSACTIONS
# ==========================================

@router.get(
    "/recent-transactions",
    response_model=APIResponse[dict]
)
def get_recent_transactions(
    limit: int = Query(default=10, ge=1, le=100),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):

    expenses = (
        db.query(Expense)
        .filter(
            Expense.user_id == current_user.id
        )
        .order_by(
            Expense.expense_date.desc(),
            Expense.id.desc()
        )
        .limit(limit)
        .all()
    )

    incomes = (
        db.query(Income)
        .filter(
            Income.user_id == current_user.id
        )
        .order_by(
            Income.income_date.desc(),
            Income.id.desc()
        )
        .limit(limit)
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
        key=lambda transaction: (
            transaction["date"],
            transaction["id"]
        ),
        reverse=True
    )

    return APIResponse(
        success=True,
        message="Recent transactions retrieved successfully",
        data={
            "recent_transactions": transactions[:limit]
        }
    )


