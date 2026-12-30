
from fastapi import (
    APIRouter,
    Depends,
    HTTPException,
    status,
    Query
)

from sqlalchemy.orm import Session

from app.database import get_db
from app.models.expense import Expense
from app.models.category import Category
from app.models.user import User

from app.schemas.expense import (
    ExpenseCreate,
    ExpenseUpdate,
    ExpenseResponse
)

from app.api.dependencies import get_current_user


router = APIRouter(
    prefix="/expenses",
    tags=["Expenses"]
)


# ==========================================
# VALIDATE EXPENSE CATEGORY
# ==========================================

def validate_expense_category(
    category_id: int,
    user_id: int,
    db: Session
):

    category = db.query(Category).filter(
        Category.id == category_id,
        Category.category_type == "expense"
    ).first()

    if not category:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Expense category not found"
        )

    if category.user_id is not None and category.user_id != user_id:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Expense category not found"
        )

    return category


# ==========================================
# CREATE EXPENSE
# ==========================================

@router.post(
    "/",
    response_model=ExpenseResponse,
    status_code=status.HTTP_201_CREATED
)
def create_expense(
    expense_data: ExpenseCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):

    validate_expense_category(
        expense_data.category_id,
        current_user.id,
        db
    )

    new_expense = Expense(
        title=expense_data.title,
        amount=expense_data.amount,
        description=expense_data.description,
        expense_date=expense_data.expense_date,
        payment_method=expense_data.payment_method,
        category_id=expense_data.category_id,
        user_id=current_user.id
    )

    db.add(new_expense)
    db.commit()
    db.refresh(new_expense)

    return new_expense


# ==========================================
# GET ALL EXPENSES
# ==========================================

@router.get(
    "/",
    response_model=list[ExpenseResponse]
)
def get_all_expenses(
    skip: int = Query(default=0, ge=0),
    limit: int = Query(default=20, ge=1, le=100),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):

    expenses = db.query(Expense).filter(
        Expense.user_id == current_user.id
    ).order_by(
        Expense.expense_date.desc()
    ).offset(skip).limit(limit).all()

    return expenses


# ==========================================
# GET EXPENSE BY ID
# ==========================================

@router.get(
    "/{expense_id}",
    response_model=ExpenseResponse
)
def get_expense(
    expense_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):

    expense = db.query(Expense).filter(
        Expense.id == expense_id,
        Expense.user_id == current_user.id
    ).first()

    if not expense:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Expense not found"
        )

    return expense


# ==========================================
# UPDATE EXPENSE
# ==========================================

@router.put(
    "/{expense_id}",
    response_model=ExpenseResponse
)
def update_expense(
    expense_id: int,
    expense_data: ExpenseUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):

    expense = db.query(Expense).filter(
        Expense.id == expense_id,
        Expense.user_id == current_user.id
    ).first()

    if not expense:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Expense not found"
        )

    update_data = expense_data.model_dump(
        exclude_unset=True
    )

    if "category_id" in update_data:
        validate_expense_category(
            update_data["category_id"],
            current_user.id,
            db
        )

    for field, value in update_data.items():
        setattr(expense, field, value)

    db.commit()
    db.refresh(expense)

    return expense


# ==========================================
# DELETE EXPENSE
# ==========================================

@router.delete(
    "/{expense_id}",
    status_code=status.HTTP_200_OK
)
def delete_expense(
    expense_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):

    expense = db.query(Expense).filter(
        Expense.id == expense_id,
        Expense.user_id == current_user.id
    ).first()

    if not expense:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Expense not found"
        )

    db.delete(expense)
    db.commit()

    return {
        "message": "Expense deleted successfully"
    }
