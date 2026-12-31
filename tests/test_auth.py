
import pytest

from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.main import app
from app.database import Base, get_db
from app.models.user import User
from app.services.security import get_password_hash


# Create temporary SQLite database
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


@pytest.fixture
def client():
    Base.metadata.create_all(bind=engine)

    app.dependency_overrides[get_db] = override_get_db

    with TestClient(app) as test_client:
        yield test_client

    app.dependency_overrides.clear()
    Base.metadata.drop_all(bind=engine)


def create_test_user(
    email="testuser@example.com",
    password="Test@12345",
    is_active=True
):
    db = TestingSessionLocal()

    user = User(
        full_name="Test User",
        email=email,
        hashed_password=get_password_hash(password),
        is_active=is_active
    )

    db.add(user)
    db.commit()
    db.close()


def test_user_registration_and_login(client):
    # Register user
    registration_response = client.post(
        "/auth/register",
        json={
            "full_name": "Test User",
            "email": "testuser@example.com",
            "password": "Test@12345"
        }
    )

    assert registration_response.status_code == 201

    registration_data = registration_response.json()

    assert registration_data["full_name"] == "Test User"
    assert registration_data["email"] == "testuser@example.com"
    assert "hashed_password" not in registration_data

    # Login user
    login_response = client.post(
        "/auth/login",
        json={
            "email": "testuser@example.com",
            "password": "Test@12345"
        }
    )

    assert login_response.status_code == 200

    login_data = login_response.json()

    assert "access_token" in login_data
    assert login_data["token_type"] == "bearer"


def test_registration_with_duplicate_email(client):
    create_test_user()

    response = client.post(
        "/auth/register",
        json={
            "full_name": "Another User",
            "email": "testuser@example.com",
            "password": "Another@123"
        }
    )

    assert response.status_code == 409


def test_login_with_incorrect_password(client):
    create_test_user()

    response = client.post(
        "/auth/login",
        json={
            "email": "testuser@example.com",
            "password": "WrongPassword123"
        }
    )

    assert response.status_code == 401


def test_login_with_nonexistent_email(client):
    response = client.post(
        "/auth/login",
        json={
            "email": "unknown@example.com",
            "password": "Test@12345"
        }
    )

    assert response.status_code == 401


def test_login_with_inactive_user(client):
    create_test_user(is_active=False)

    response = client.post(
        "/auth/login",
        json={
            "email": "testuser@example.com",
            "password": "Test@12345"
        }
    )

    assert response.status_code == 403


 