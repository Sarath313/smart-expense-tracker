
from datetime import date

from fastapi import (
    APIRouter,
    Depends,
    HTTPException,
    status,
    Query
)

from sqlalchemy.orm import Session, joinedload

from app.database import get_db
from app.models.income import Income
from app.models.category import Category
from app.models.user import User

from app.schemas.income import (
    IncomeCreate,
    IncomeUpdate,
    IncomeResponse
)

from app.schemas.common import APIResponse

from app.api.dependencies import get_current_user


router = APIRouter(
    prefix="/income",
    tags=["Income"]
)


# ==========================================
# VALIDATE INCOME CATEGORY
# ==========================================

def validate_income_category(
    category_id: int,
    user_id: int,
    db: Session
):

    category = db.query(Category).filter(
        Category.id == category_id,
        Category.category_type == "income"
    ).first()

    if not category or (
        category.user_id is not None and category.user_id != user_id
    ):
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Income category not found"
        )

    return category


# ==========================================
# CREATE INCOME
# ==========================================

@router.post(
    "/",
    response_model=APIResponse[IncomeResponse],
    status_code=status.HTTP_201_CREATED
)
def create_income(
    income_data: IncomeCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):

    validate_income_category(
        income_data.category_id,
        current_user.id,
        db
    )

    new_income = Income(
        title=income_data.title,
        amount=income_data.amount,
        description=income_data.description,
        income_date=income_data.income_date,
        income_source=income_data.income_source,
        category_id=income_data.category_id,
        user_id=current_user.id
    )

    db.add(new_income)
    db.commit()

    db.refresh(
        new_income,
        attribute_names=["category"]
    )

    return APIResponse(
        success=True,
        message="Income created successfully",
        data=new_income
    )


# ==========================================
# GET ALL INCOME WITH FILTERING
# ==========================================

@router.get(
    "/",
    response_model=APIResponse[dict]
)
def get_all_income(
    search: str | None = Query(default=None, min_length=1, max_length=150),
    category_id: int | None = Query(default=None, ge=1),
    date_from: date | None = Query(default=None),
    date_to: date | None = Query(default=None),
    min_amount: float | None = Query(default=None, ge=0),
    max_amount: float | None = Query(default=None, ge=0),
    skip: int = Query(default=0, ge=0),
    limit: int = Query(default=20, ge=1, le=100),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):

    # Start with the current user's income records only
    query = db.query(Income).options(
        joinedload(Income.category)
    ).filter(
        Income.user_id == current_user.id
    )

    # Search by income title
    if search:
        query = query.filter(
            Income.title.ilike(f"%{search.strip()}%")
        )

    # Filter by category
    if category_id is not None:
        query = query.filter(
            Income.category_id == category_id
        )

    # Filter by date range
    if date_from and date_to and date_from > date_to:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="date_from cannot be later than date_to"
        )

    if date_from:
        query = query.filter(
            Income.income_date >= date_from
        )

    if date_to:
        query = query.filter(
            Income.income_date <= date_to
        )

    # Filter by amount range
    if (
        min_amount is not None
        and max_amount is not None
        and min_amount > max_amount
    ):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="min_amount cannot be greater than max_amount"
        )

    if min_amount is not None:
        query = query.filter(
            Income.amount >= min_amount
        )

    if max_amount is not None:
        query = query.filter(
            Income.amount <= max_amount
        )

    # Get total count before pagination
    total = query.count()

    # Apply sorting and pagination
    incomes = (
        query
        .order_by(
            Income.income_date.desc(),
            Income.id.desc()
        )
        .offset(skip)
        .limit(limit)
        .all()
    )

    # Convert database objects into Pydantic response objects
    income_items = [
        IncomeResponse.model_validate(income)
        for income in incomes
    ]

    return APIResponse(
        success=True,
        message="Income records retrieved successfully",
        data={
            "items": income_items,
            "total": total,
            "skip": skip,
            "limit": limit,
            "has_more": skip + len(income_items) < total
        }
    )


# ==========================================
# GET INCOME BY ID
# ==========================================

@router.get(
    "/{income_id}",
    response_model=APIResponse[IncomeResponse]
)
def get_income(
    income_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):

    income = db.query(Income).options(
        joinedload(Income.category)
    ).filter(
        Income.id == income_id,
        Income.user_id == current_user.id
    ).first()

    if not income:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Income not found"
        )

    return APIResponse(
        success=True,
        message="Income retrieved successfully",
        data=income
    )


# ==========================================
# UPDATE INCOME
# ==========================================

@router.put(
    "/{income_id}",
    response_model=APIResponse[IncomeResponse]
)
def update_income(
    income_id: int,
    income_data: IncomeUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):

    income = db.query(Income).filter(
        Income.id == income_id,
        Income.user_id == current_user.id
    ).first()

    if not income:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Income not found"
        )

    update_data = income_data.model_dump(
        exclude_unset=True
    )

    if "category_id" in update_data:
        validate_income_category(
            update_data["category_id"],
            current_user.id,
            db
        )

    for field, value in update_data.items():
        setattr(income, field, value)

    db.commit()

    db.refresh(
        income,
        attribute_names=["category"]
    )

    return APIResponse(
        success=True,
        message="Income updated successfully",
        data=income
    )


# ==========================================
# DELETE INCOME
# ==========================================

@router.delete(
    "/{income_id}",
    response_model=APIResponse[dict]
)
def delete_income(
    income_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):

    income = db.query(Income).filter(
        Income.id == income_id,
        Income.user_id == current_user.id
    ).first()

    if not income:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Income not found"
        )

    db.delete(income)
    db.commit()

    return APIResponse(
        success=True,
        message="Income deleted successfully",
        data={
            "income_id": income_id
        }
    )



