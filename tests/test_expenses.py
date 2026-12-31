
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.main import app
from app.database import Base, get_db
from app.models.user import User
from app.models.category import Category
from app.services.security import get_password_hash


TEST_DATABASE_URL = "sqlite://"

engine = create_engine(
    TEST_DATABASE_URL,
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


def setup_test_data():
    Base.metadata.create_all(bind=engine)

    db = TestingSessionLocal()

    user = User(
        full_name="Test User",
        email="expense_test@example.com",
        hashed_password=get_password_hash("Test@12345"),
        is_active=True
    )

    db.add(user)
    db.commit()
    db.refresh(user)

    category = Category(
        name="Food",
        category_type="expense",
        is_default=True,
        user_id=None
    )

    db.add(category)
    db.commit()

    db.close()


def teardown_test_data():
    Base.metadata.drop_all(bind=engine)


def test_expense_crud_operations():
    setup_test_data()

    app.dependency_overrides[get_db] = override_get_db

    try:
        with TestClient(app) as client:

            # Login
            login_response = client.post(
                "/auth/login",
                json={
                    "email": "expense_test@example.com",
                    "password": "Test@12345"
                }
            )

            assert login_response.status_code == 200

            token = login_response.json()["access_token"]

            headers = {
                "Authorization": f"Bearer {token}"
            }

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

            expense_id = create_response.json()["id"]

            assert create_response.json()["title"] == "Lunch"

            # Get all expenses
            get_all_response = client.get(
                "/expenses/",
                headers=headers
            )

            assert get_all_response.status_code == 200
            assert len(get_all_response.json()) == 1

            # Get expense by ID
            get_response = client.get(
                f"/expenses/{expense_id}",
                headers=headers
            )

            assert get_response.status_code == 200
            assert get_response.json()["title"] == "Lunch"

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
            assert update_response.json()["title"] == "Dinner"
            assert float(update_response.json()["amount"]) == 250.0

            # Delete expense
            delete_response = client.delete(
                f"/expenses/{expense_id}",
                headers=headers
            )

            assert delete_response.status_code == 200

            assert delete_response.json()["message"] == (
                "Expense deleted successfully"
            )

    finally:
        app.dependency_overrides.clear()
        teardown_test_data()
