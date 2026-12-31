
from datetime import date
from decimal import Decimal

from fastapi import (
    APIRouter,
    Depends,
    HTTPException,
    status,
    Query
)

from sqlalchemy.orm import Session, joinedload

from app.database import get_db
from app.models.expense import Expense
from app.models.category import Category
from app.models.user import User

from app.schemas.expense import (
    ExpenseCreate,
    ExpenseUpdate,
    ExpenseResponse
)

from app.schemas.common import APIResponse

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
    response_model=APIResponse[ExpenseResponse],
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

    # Load category relationship
    db.refresh(new_expense, attribute_names=["category"])

    return APIResponse(
        success=True,
        message="Expense created successfully",
        data=new_expense
    )


# ==========================================
# GET ALL EXPENSES WITH FILTERING
# ==========================================

@router.get(
    "/",
    response_model=APIResponse[dict]
)
def get_all_expenses(
    search: str | None = Query(
        default=None,
        min_length=1,
        max_length=150
    ),
    category_id: int | None = Query(
        default=None,
        gt=0
    ),
    date_from: date | None = None,
    date_to: date | None = None,
    min_amount: Decimal | None = Query(
        default=None,
        ge=0
    ),
    max_amount: Decimal | None = Query(
        default=None,
        ge=0
    ),
    skip: int = Query(
        default=0,
        ge=0
    ),
    limit: int = Query(
        default=20,
        ge=1,
        le=100
    ),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):

    # Validate date range
    if date_from and date_to and date_from > date_to:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="date_from cannot be later than date_to"
        )

    # Validate amount range
    if (
        min_amount is not None
        and max_amount is not None
        and min_amount > max_amount
    ):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="min_amount cannot be greater than max_amount"
        )

    # Base query: current user's expenses only
    query = db.query(Expense).filter(
        Expense.user_id == current_user.id
    )

    # Search by expense title
    if search:
        query = query.filter(
            Expense.title.ilike(f"%{search}%")
        )

    # Filter by category
    if category_id is not None:
        query = query.filter(
            Expense.category_id == category_id
        )

    # Filter by date range
    if date_from is not None:
        query = query.filter(
            Expense.expense_date >= date_from
        )

    if date_to is not None:
        query = query.filter(
            Expense.expense_date <= date_to
        )

    # Filter by amount range
    if min_amount is not None:
        query = query.filter(
            Expense.amount >= min_amount
        )

    if max_amount is not None:
        query = query.filter(
            Expense.amount <= max_amount
        )

    # Count matching records before pagination
    total = query.count()

    # Fetch expenses and categories together
    expenses = (
        query
        .options(joinedload(Expense.category))
        .order_by(
            Expense.expense_date.desc(),
            Expense.id.desc()
        )
        .offset(skip)
        .limit(limit)
        .all()
    )

    # Convert SQLAlchemy objects into Pydantic objects
    expense_items = [
        ExpenseResponse.model_validate(expense)
        for expense in expenses
    ]

    return APIResponse(
        success=True,
        message="Expenses retrieved successfully",
        data={
            "items": expense_items,
            "total": total,
            "skip": skip,
            "limit": limit,
            "has_more": skip + len(expense_items) < total
        }
    )


# ==========================================
# GET EXPENSE BY ID
# ==========================================

@router.get(
    "/{expense_id}",
    response_model=APIResponse[ExpenseResponse]
)
def get_expense(
    expense_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):

    expense = (
        db.query(Expense)
        .options(joinedload(Expense.category))
        .filter(
            Expense.id == expense_id,
            Expense.user_id == current_user.id
        )
        .first()
    )

    if not expense:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Expense not found"
        )

    return APIResponse(
        success=True,
        message="Expense retrieved successfully",
        data=expense
    )


# ==========================================
# UPDATE EXPENSE
# ==========================================

@router.put(
    "/{expense_id}",
    response_model=APIResponse[ExpenseResponse]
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

    # Refresh expense and load its category
    db.refresh(expense, attribute_names=["category"])

    return APIResponse(
        success=True,
        message="Expense updated successfully",
        data=expense
    )


# ==========================================
# DELETE EXPENSE
# ==========================================

@router.delete(
    "/{expense_id}",
    response_model=APIResponse[dict]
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

    return APIResponse(
        success=True,
        message="Expense deleted successfully",
        data={
            "expense_id": expense_id
        }
    )

