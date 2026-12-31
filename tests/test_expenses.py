
import pytest

from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.main import app
from app.database import Base, get_db
from app.models.user import User
from app.models.category import Category
from app.services.security import get_password_hash


engine = create_engine(
    "sqlite://",
    connect_args={"check_same_thread": False},
    poolclass=StaticPool
)

TestingSessionLocal = sessionmaker(
    autocommit=False,
    autoflush=False,
    bind=engine
)


def override_get_db():
    db = TestingSessionLocal()

    try:
        yield db
    finally:
        db.close()


@pytest.fixture
def setup_expense_test():

    Base.metadata.create_all(bind=engine)

    db = TestingSessionLocal()

    user = User(
        full_name="Expense Test User",
        email="expense_test@example.com",
        hashed_password=get_password_hash("Test@12345"),
        is_active=True
    )

    db.add(user)
    db.commit()

    category = Category(
        name="Food",
        category_type="expense",
        is_default=True,
        user_id=None
    )

    db.add(category)
    db.commit()

    db.close()

    app.dependency_overrides[get_db] = override_get_db

    with TestClient(app) as client:

        login_response = client.post(
            "/auth/login",
            json={
                "email": "expense_test@example.com",
                "password": "Test@12345"
            }
        )

        token = login_response.json()["access_token"]

        headers = {
            "Authorization": f"Bearer {token}"
        }

        yield client, headers

    app.dependency_overrides.clear()

    Base.metadata.drop_all(bind=engine)


# ==========================================
# EXPENSE CRUD TEST
# ==========================================

def test_expense_crud_operations(setup_expense_test):

    client, headers = setup_expense_test

    # Create expense

    create_response = client.post(
        "/expenses/",
        json={
            "title": "Lunch",
            "amount": 150,
            "description": "Office lunch",
            "expense_date": "2026-12-31",
            "payment_method": "UPI",
            "category_id": 1
        },
        headers=headers
    )

    assert create_response.status_code == 201

    create_data = create_response.json()

    assert create_data["success"] is True
    assert create_data["message"] == "Expense created successfully"

    expense_id = create_data["data"]["id"]

    assert create_data["data"]["title"] == "Lunch"

        # Get all expenses

    get_all_response = client.get(
        "/expenses/",
        headers=headers
    )

    assert get_all_response.status_code == 200

    get_all_data = get_all_response.json()

    assert get_all_data["success"] is True
    assert get_all_data["message"] == "Expenses retrieved successfully"

    assert len(get_all_data["data"]["items"]) == 1
    assert get_all_data["data"]["total"] == 1
    assert get_all_data["data"]["skip"] == 0
    assert get_all_data["data"]["limit"] == 20
    assert get_all_data["data"]["has_more"] is False

    assert get_all_data["data"]["items"][0]["title"] == "Lunch"

    # Get expense by ID

    get_response = client.get(
        f"/expenses/{expense_id}",
        headers=headers
    )

    assert get_response.status_code == 200

    get_data = get_response.json()

    assert get_data["success"] is True
    assert get_data["data"]["title"] == "Lunch"

    # Update expense

    update_response = client.put(
        f"/expenses/{expense_id}",
        json={
            "title": "Dinner",
            "amount": 250
        },
        headers=headers
    )

    assert update_response.status_code == 200

    update_data = update_response.json()

    assert update_data["success"] is True
    assert update_data["message"] == "Expense updated successfully"
    assert update_data["data"]["title"] == "Dinner"
    assert float(update_data["data"]["amount"]) == 250.0

    # Delete expense

    delete_response = client.delete(
        f"/expenses/{expense_id}",
        headers=headers
    )

    assert delete_response.status_code == 200

    delete_data = delete_response.json()

    assert delete_data["success"] is True
    assert delete_data["message"] == "Expense deleted successfully"
    assert delete_data["data"]["expense_id"] == expense_id


# ==========================================
# INVALID AMOUNT TESTS
# ==========================================

@pytest.mark.parametrize("amount", [-100, 0])
def test_expense_rejects_invalid_amount(
    setup_expense_test,
    amount
):

    client, headers = setup_expense_test

    response = client.post(
        "/expenses/",
        json={
            "title": "Invalid Expense",
            "amount": amount,
            "description": "Testing invalid amount",
            "expense_date": "2026-12-31",
            "payment_method": "UPI",
            "category_id": 1
        },
        headers=headers
    )

    assert response.status_code == 422


# ==========================================
# INVALID CATEGORY TEST
# ==========================================

def test_expense_rejects_invalid_category(setup_expense_test):

    client, headers = setup_expense_test

    response = client.post(
        "/expenses/",
        json={
            "title": "Invalid Category Expense",
            "amount": 100,
            "description": "Testing category validation",
            "expense_date": "2026-12-31",
            "payment_method": "UPI",
            "category_id": 9999
        },
        headers=headers
    )

    assert response.status_code == 404

