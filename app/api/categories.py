
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.category import Category
from app.models.user import User
from app.schemas.common import APIResponse
from app.api.dependencies import get_current_user

router = APIRouter(
    prefix="/categories",
    tags=["Categories"]
)


@router.get("/", response_model=APIResponse[dict])
def get_categories(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    categories = (
        db.query(Category)
        .filter(
            (Category.user_id == None) |
            (Category.user_id == current_user.id)
        )
        .order_by(Category.category_type, Category.name)
        .all()
    )

    return APIResponse(
        success=True,
        message="Categories retrieved successfully",
        data={
            "categories": [
                {
                    "id": category.id,
                    "name": category.name,
                    "category_type": category.category_type,
                    "is_default": category.is_default
                }
                for category in categories
            ]
        }
    )

