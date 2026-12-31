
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


# ==========================================
# TEST DATABASE CONFIGURATION
# ==========================================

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


# ==========================================
# DATABASE DEPENDENCY OVERRIDE
# ==========================================

def override_get_db():

    db = TestingSessionLocal()

    try:
        yield db
    finally:
        db.close()


# ==========================================
# TEST DATA CREATION HELPER
# ==========================================

def create_dashboard_test_data():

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

    db.add_all([
        expense_category,
        income_category
    ])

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

    db.add_all([
        income,
        expense
    ])

    db.commit()
    db.close()


# ==========================================
# TEST CLIENT HELPER
# ==========================================

def get_authenticated_client():

    client = TestClient(app)

    login_response = client.post(
        "/auth/login",
        json={
            "email": "dashboard_test@example.com",
            "password": "Test@12345"
        }
    )

    assert login_response.status_code == 200

    token = login_response.json()["access_token"]

    client.headers.update({
        "Authorization": f"Bearer {token}"
    })

    return client


# ==========================================
# DASHBOARD ENDPOINT TEST
# ==========================================

def test_dashboard_endpoints():

    create_dashboard_test_data()

    app.dependency_overrides[get_db] = override_get_db

    try:

        with get_authenticated_client() as client:

            # ==================================
            # TEST OVERALL DASHBOARD SUMMARY
            # ==================================

            summary_response = client.get(
                "/dashboard/summary"
            )

            assert summary_response.status_code == 200

            summary_result = summary_response.json()

            assert summary_result["success"] is True

            assert summary_result["message"] == (
                "Dashboard summary retrieved successfully"
            )

            summary = summary_result["data"]

            assert float(summary["total_income"]) == 39000
            assert float(summary["total_expenses"]) == 150
            assert float(summary["balance"]) == 38850

            assert summary["total_income_count"] == 1
            assert summary["total_expense_count"] == 1
            assert summary["total_transactions"] == 2
            assert float(summary["average_expense"]) == 150

            # ==================================
            # TEST MONTHLY SUMMARY
            # ==================================

            monthly_response = client.get(
                "/dashboard/monthly?year=2026&month=12"
            )

            assert monthly_response.status_code == 200

            monthly_result = monthly_response.json()

            assert monthly_result["success"] is True

            assert monthly_result["message"] == (
                "Monthly financial summary retrieved successfully"
            )

            monthly = monthly_result["data"]

            assert monthly["year"] == 2026
            assert monthly["month"] == 12

            assert float(monthly["monthly_income"]) == 39000
            assert float(monthly["monthly_expenses"]) == 150
            assert float(monthly["monthly_balance"]) == 38850

            # ==================================
            # TEST EXPENSE BREAKDOWN
            # ==================================

            breakdown_response = client.get(
                "/dashboard/expense-breakdown"
            )

            assert breakdown_response.status_code == 200

            breakdown_result = breakdown_response.json()

            assert breakdown_result["success"] is True

            breakdown = breakdown_result["data"]["expense_breakdown"]

            assert len(breakdown) == 1
            assert breakdown[0]["category_name"] == "Food"

            assert float(
                breakdown[0]["total_amount"]
            ) == 150

            # ==================================
            # TEST RECENT TRANSACTIONS
            # ==================================

            recent_response = client.get(
                "/dashboard/recent-transactions?limit=10"
            )

            assert recent_response.status_code == 200

            recent_result = recent_response.json()

            assert recent_result["success"] is True

            transactions = (
                recent_result["data"]["recent_transactions"]
            )

            assert len(transactions) == 2

            assert transactions[0]["title"] == "Lunch"
            assert transactions[0]["type"] == "expense"

            assert transactions[1]["title"] == "Monthly Salary"
            assert transactions[1]["type"] == "income"

    finally:

        app.dependency_overrides.clear()
        Base.metadata.drop_all(bind=engine)


# ==========================================
# MONTHLY TRENDS TEST
# ==========================================

def test_monthly_trends():

    create_dashboard_test_data()

    app.dependency_overrides[get_db] = override_get_db

    try:

        with get_authenticated_client() as client:

            response = client.get(
                "/dashboard/monthly-trends?months=6"
            )

            assert response.status_code == 200

            result = response.json()

            assert result["success"] is True

            assert result["message"] == (
                "Monthly financial trends retrieved successfully"
            )

            data = result["data"]

            assert data["period_months"] == 6

            trends = data["monthly_trends"]

            assert len(trends) == 6

            # Verify chronological ordering
            trend_months = [
                (item["year"], item["month"])
                for item in trends
            ]

            assert trend_months == sorted(trend_months)

            # Verify December 2026 values
            december = next(
                item for item in trends
                if item["year"] == 2026
                and item["month"] == 12
            )

            assert float(december["income"]) == 39000
            assert float(december["expenses"]) == 150
            assert float(december["balance"]) == 38850

            # Verify months without transactions return zero
            for item in trends:
                if item["month"] != 12 or item["year"] != 2026:
                    assert float(item["income"]) == 0
                    assert float(item["expenses"]) == 0
                    assert float(item["balance"]) == 0

    finally:

        app.dependency_overrides.clear()
        Base.metadata.drop_all(bind=engine)


# ==========================================
# INVALID MONTH COUNT TESTS
# ==========================================

def test_monthly_trends_rejects_invalid_month_count():

    create_dashboard_test_data()

    app.dependency_overrides[get_db] = override_get_db

    try:

        with get_authenticated_client() as client:

            # Zero months should be rejected
            response_zero = client.get(
                "/dashboard/monthly-trends?months=0"
            )

            assert response_zero.status_code == 422

            # More than 12 months should be rejected
            response_excess = client.get(
                "/dashboard/monthly-trends?months=13"
            )

            assert response_excess.status_code == 422

    finally:

        app.dependency_overrides.clear()
        Base.metadata.drop_all(bind=engine)



