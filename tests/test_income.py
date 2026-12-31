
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


def test_income_crud_operations():
    Base.metadata.create_all(bind=engine)

    db = TestingSessionLocal()

    user = User(
        full_name="Income Test User",
        email="income_test@example.com",
        hashed_password=get_password_hash("Test@12345"),
        is_active=True
    )

    db.add(user)
    db.commit()
    db.refresh(user)

    category = Category(
        name="Salary",
        category_type="income",
        is_default=True,
        user_id=None
    )

    db.add(category)
    db.commit()
    db.close()

    app.dependency_overrides[get_db] = override_get_db

    try:
        with TestClient(app) as client:

            # Login
            login_response = client.post(
                "/auth/login",
                json={
                    "email": "income_test@example.com",
                    "password": "Test@12345"
                }
            )

            assert login_response.status_code == 200

            token = login_response.json()["access_token"]

            headers = {
                "Authorization": f"Bearer {token}"
            }

            # Create income
            create_response = client.post(
                "/income/",
                json={
                    "title": "Monthly Salary",
                    "amount": 39000,
                    "description": "Monthly salary credit",
                    "income_date": "2026-12-31",
                    "income_source": "Job",
                    "category_id": 1
                },
                headers=headers
            )

            assert create_response.status_code == 201

            income_id = create_response.json()["id"]

            assert create_response.json()["title"] == "Monthly Salary"

            # Get all income
            get_all_response = client.get(
                "/income/",
                headers=headers
            )

            assert get_all_response.status_code == 200
            assert len(get_all_response.json()) == 1

            # Get income by ID
            get_response = client.get(
                f"/income/{income_id}",
                headers=headers
            )

            assert get_response.status_code == 200
            assert get_response.json()["title"] == "Monthly Salary"

            # Update income
            update_response = client.put(
                f"/income/{income_id}",
                json={
                    "title": "Updated Salary",
                    "amount": 42000
                },
                headers=headers
            )

            assert update_response.status_code == 200
            assert update_response.json()["title"] == "Updated Salary"
            assert float(update_response.json()["amount"]) == 42000.0

            # Delete income
            delete_response = client.delete(
                f"/income/{income_id}",
                headers=headers
            )

            assert delete_response.status_code == 200

            assert delete_response.json()["message"] == (
                "Income deleted successfully"
            )

    finally:
        app.dependency_overrides.clear()
        Base.metadata.drop_all(bind=engine)


