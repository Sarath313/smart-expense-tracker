
from datetime import timedelta

from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.main import app
from app.database import Base, get_db
from app.models.user import User
from app.models.category import Category

from app.services.security import (
    get_password_hash,
    create_access_token,
)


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
# CREATE TEST USER
# ==========================================

def create_test_user(
    email,
    full_name="Test User",
    is_active=True
):

    db = TestingSessionLocal()

    user = User(
        full_name=full_name,
        email=email,
        hashed_password=get_password_hash("Test@12345"),
        is_active=is_active
    )

    db.add(user)
    db.commit()
    db.refresh(user)

    user_id = user.id

    db.close()

    return user_id


# ==========================================
# CREATE TEST USERS AND CATEGORY
# ==========================================

def create_test_users_and_category(
    category_name,
    category_type
):

    user_a_id = create_test_user(
        "user_a@example.com",
        "Test User A"
    )

    create_test_user(
        "user_b@example.com",
        "Test User B"
    )

    db = TestingSessionLocal()

    category = Category(
        name=category_name,
        category_type=category_type,
        is_default=True,
        user_id=None
    )

    db.add(category)
    db.commit()
    db.refresh(category)

    category_id = category.id

    db.close()

    return user_a_id, category_id


# ==========================================
# LOGIN TEST USER
# ==========================================

def login_user(client, email, password):

    response = client.post(
        "/auth/login",
        json={
            "email": email,
            "password": password
        }
    )

    assert response.status_code == 200

    token = response.json()["access_token"]

    return {
        "Authorization": f"Bearer {token}"
    }


# ==========================================
# EXPENSE OWNERSHIP AUTHORIZATION
# ==========================================

def test_users_cannot_access_other_users_expenses():

    Base.metadata.create_all(bind=engine)

    app.dependency_overrides[get_db] = override_get_db

    try:

        with TestClient(app) as client:

            _, category_id = create_test_users_and_category(
                "Food",
                "expense"
            )

            headers_a = login_user(
                client,
                "user_a@example.com",
                "Test@12345"
            )

            headers_b = login_user(
                client,
                "user_b@example.com",
                "Test@12345"
            )

            # User A creates an expense

            create_response = client.post(
                "/expenses/",
                json={
                    "title": "Private Lunch",
                    "amount": 250,
                    "description": "User A private expense",
                    "expense_date": "2026-12-31",
                    "payment_method": "UPI",
                    "category_id": category_id
                },
                headers=headers_a
            )

            assert create_response.status_code == 201

            create_data = create_response.json()

            assert create_data["success"] is True

            expense_id = create_data["data"]["id"]

            # User B tries to access User A's expense

            get_response = client.get(
                f"/expenses/{expense_id}",
                headers=headers_b
            )

            assert get_response.status_code == 404

            # User B tries to update User A's expense

            update_response = client.put(
                f"/expenses/{expense_id}",
                json={
                    "title": "Unauthorized Update",
                    "amount": 500
                },
                headers=headers_b
            )

            assert update_response.status_code == 404

            # User B tries to delete User A's expense

            delete_response = client.delete(
                f"/expenses/{expense_id}",
                headers=headers_b
            )

            assert delete_response.status_code == 404

    finally:

        app.dependency_overrides.clear()

        Base.metadata.drop_all(bind=engine)


# ==========================================
# INCOME OWNERSHIP AUTHORIZATION
# ==========================================

def test_users_cannot_access_other_users_income():

    Base.metadata.create_all(bind=engine)

    app.dependency_overrides[get_db] = override_get_db

    try:

        with TestClient(app) as client:

            _, category_id = create_test_users_and_category(
                "Salary",
                "income"
            )

            headers_a = login_user(
                client,
                "user_a@example.com",
                "Test@12345"
            )

            headers_b = login_user(
                client,
                "user_b@example.com",
                "Test@12345"
            )

            # User A creates income

            create_response = client.post(
                "/income/",
                json={
                    "title": "Private Salary",
                    "amount": 39000,
                    "description": "User A salary",
                    "income_date": "2026-12-31",
                    "income_source": "Job",
                    "category_id": category_id
                },
                headers=headers_a
            )

            assert create_response.status_code == 201

            create_data = create_response.json()

            assert create_data["success"] is True

            income_id = create_data["data"]["id"]

            # User B tries to access User A's income

            get_response = client.get(
                f"/income/{income_id}",
                headers=headers_b
            )

            assert get_response.status_code == 404

            # User B tries to update User A's income

            update_response = client.put(
                f"/income/{income_id}",
                json={
                    "title": "Unauthorized Salary Update",
                    "amount": 50000
                },
                headers=headers_b
            )

            assert update_response.status_code == 404

            # User B tries to delete User A's income

            delete_response = client.delete(
                f"/income/{income_id}",
                headers=headers_b
            )

            assert delete_response.status_code == 404

    finally:

        app.dependency_overrides.clear()

        Base.metadata.drop_all(bind=engine)


# ==========================================
# MISSING AUTHENTICATION TOKEN
# ==========================================

def test_access_without_token():

    Base.metadata.create_all(bind=engine)

    app.dependency_overrides[get_db] = override_get_db

    try:

        with TestClient(app) as client:

            response = client.get("/auth/me")

            assert response.status_code == 401

    finally:

        app.dependency_overrides.clear()

        Base.metadata.drop_all(bind=engine)


# ==========================================
# INVALID JWT TOKEN
# ==========================================

def test_access_with_invalid_token():

    Base.metadata.create_all(bind=engine)

    app.dependency_overrides[get_db] = override_get_db

    try:

        with TestClient(app) as client:

            headers = {
                "Authorization": "Bearer invalid.jwt.token"
            }

            response = client.get(
                "/auth/me",
                headers=headers
            )

            assert response.status_code == 401

    finally:

        app.dependency_overrides.clear()

        Base.metadata.drop_all(bind=engine)


# ==========================================
# EXPIRED JWT TOKEN
# ==========================================

def test_access_with_expired_token():

    Base.metadata.create_all(bind=engine)

    app.dependency_overrides[get_db] = override_get_db

    try:

        with TestClient(app) as client:

            user_id = create_test_user(
                "expired_user@example.com"
            )

            expired_token = create_access_token(
                data={"sub": str(user_id)},
                expires_delta=timedelta(minutes=-1)
            )

            headers = {
                "Authorization": f"Bearer {expired_token}"
            }

            response = client.get(
                "/auth/me",
                headers=headers
            )

            assert response.status_code == 401

    finally:

        app.dependency_overrides.clear()

        Base.metadata.drop_all(bind=engine)


# ==========================================
# INACTIVE USER AUTHORIZATION
# ==========================================

def test_inactive_user_cannot_access_protected_endpoint():

    Base.metadata.create_all(bind=engine)

    app.dependency_overrides[get_db] = override_get_db

    try:

        with TestClient(app) as client:

            user_id = create_test_user(
                "inactive_user@example.com",
                is_active=False
            )

            token = create_access_token(
                data={"sub": str(user_id)}
            )

            headers = {
                "Authorization": f"Bearer {token}"
            }

            response = client.get(
                "/auth/me",
                headers=headers
            )

            assert response.status_code == 403

    finally:

        app.dependency_overrides.clear()

        Base.metadata.drop_all(bind=engine)


