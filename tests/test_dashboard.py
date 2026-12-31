
from datetime import date

from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.main import app
from app.database import Base, get_db
from app.models.user import User
from app.models.category import Category
from app.models.income import Income
from app.models.expense import Expense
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


def test_dashboard_endpoints():
    Base.metadata.create_all(bind=engine)

    db = TestingSessionLocal()

    user = User(
        full_name="Dashboard Test User",
        email="dashboard_test@example.com",
        hashed_password=get_password_hash("Test@12345"),
        is_active=True
    )

    db.add(user)
    db.commit()
    db.refresh(user)

    expense_category = Category(
        name="Food",
        category_type="expense",
        is_default=True,
        user_id=None
    )

    income_category = Category(
        name="Salary",
        category_type="income",
        is_default=True,
        user_id=None
    )

    db.add_all([expense_category, income_category])
    db.commit()
    db.refresh(expense_category)
    db.refresh(income_category)

    income = Income(
        title="Monthly Salary",
        amount=39000,
        description="Monthly salary",
        income_date=date(2026, 12, 15),
        income_source="Job",
        user_id=user.id,
        category_id=income_category.id
    )

    expense = Expense(
        title="Lunch",
        amount=150,
        description="Office lunch",
        expense_date=date(2026, 12, 20),
        payment_method="UPI",
        user_id=user.id,
        category_id=expense_category.id
    )

    db.add_all([income, expense])
    db.commit()
    db.close()

    app.dependency_overrides[get_db] = override_get_db

    try:
        with TestClient(app) as client:

            # Login
            login_response = client.post(
                "/auth/login",
                json={
                    "email": "dashboard_test@example.com",
                    "password": "Test@12345"
                }
            )

            assert login_response.status_code == 200

            token = login_response.json()["access_token"]

            headers = {
                "Authorization": f"Bearer {token}"
            }

            # Test overall summary
            summary_response = client.get(
                "/dashboard/summary",
                headers=headers
            )

            assert summary_response.status_code == 200

            summary = summary_response.json()

            assert float(summary["total_income"]) == 39000
            assert float(summary["total_expenses"]) == 150
            assert float(summary["balance"]) == 38850

            # Test monthly summary
            monthly_response = client.get(
                "/dashboard/monthly?year=2026&month=12",
                headers=headers
            )

            assert monthly_response.status_code == 200

            monthly = monthly_response.json()

            assert monthly["year"] == 2026
            assert monthly["month"] == 12
            assert float(monthly["monthly_income"]) == 39000
            assert float(monthly["monthly_expenses"]) == 150
            assert float(monthly["monthly_balance"]) == 38850

            # Test expense breakdown
            breakdown_response = client.get(
                "/dashboard/expense-breakdown",
                headers=headers
            )

            assert breakdown_response.status_code == 200

            breakdown = breakdown_response.json()["expense_breakdown"]

            assert len(breakdown) == 1
            assert breakdown[0]["category_name"] == "Food"
            assert float(breakdown[0]["total_amount"]) == 150

            # Test recent transactions
            recent_response = client.get(
                "/dashboard/recent-transactions?limit=10",
                headers=headers
            )

            assert recent_response.status_code == 200

            transactions = recent_response.json()["recent_transactions"]

            assert len(transactions) == 2
            assert transactions[0]["title"] == "Lunch"
            assert transactions[0]["type"] == "expense"
            assert transactions[1]["title"] == "Monthly Salary"
            assert transactions[1]["type"] == "income"

    finally:
        app.dependency_overrides.clear()
        Base.metadata.drop_all(bind=engine)
