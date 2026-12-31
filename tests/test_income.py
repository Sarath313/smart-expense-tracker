
import pytest

from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.main import app
from app.database import Base, get_db
from app.models.user import User
from app.models.category import Category
from app.services.security import get_password_hash, create_access_token


SQLALCHEMY_DATABASE_URL = "sqlite://"

engine = create_engine(
    SQLALCHEMY_DATABASE_URL,
    connect_args={"check_same_thread": False},
    poolclass=StaticPool,
)

TestingSessionLocal = sessionmaker(
    autocommit=False,
    autoflush=False,
    bind=engine,
)


# ==========================================
# TEST DATABASE FIXTURE
# ==========================================

@pytest.fixture
def setup_income_test():

    Base.metadata.create_all(bind=engine)

    db = TestingSessionLocal()

    user = User(
        full_name="Income Test User",
        email="income_test@example.com",
        hashed_password=get_password_hash("Test@123"),
        is_active=True,
    )

    db.add(user)
    db.commit()
    db.refresh(user)

    category = Category(
        name="Salary",
        category_type="income",
        is_default=True,
        user_id=None,
    )

    db.add(category)
    db.commit()
    db.refresh(category)

    user_id = user.id
    category_id = category.id

    db.close()

    def override_get_db():
        database = TestingSessionLocal()

        try:
            yield database
        finally:
            database.close()

    app.dependency_overrides[get_db] = override_get_db

    token = create_access_token(
        data={"sub": str(user_id)}
    )

    client = TestClient(app)

    yield {
        "client": client,
        "headers": {
            "Authorization": f"Bearer {token}"
        },
        "category_id": category_id,
    }

    client.close()

    app.dependency_overrides.clear()

    Base.metadata.drop_all(bind=engine)


# ==========================================
# INCOME CRUD TEST
# ==========================================

def test_income_crud_operations(setup_income_test):

    client = setup_income_test["client"]
    headers = setup_income_test["headers"]
    category_id = setup_income_test["category_id"]

    income_data = {
        "title": "Monthly Salary",
        "amount": 50000,
        "description": "January salary",
        "income_date": "2026-01-01",
        "income_source": "Job",
        "category_id": category_id,
    }

    # CREATE

    response = client.post(
        "/income/",
        json=income_data,
        headers=headers,
    )

    assert response.status_code == 201

    create_data = response.json()

    assert create_data["success"] is True
    assert create_data["message"] == "Income created successfully"

    income_id = create_data["data"]["id"]

    assert create_data["data"]["title"] == "Monthly Salary"

    # GET ALL

    response = client.get(
        "/income/",
        headers=headers
    )

    assert response.status_code == 200

    get_all_data = response.json()

    assert get_all_data["success"] is True
    assert get_all_data["message"] == "Income records retrieved successfully"

    assert len(get_all_data["data"]["items"]) == 1
    assert get_all_data["data"]["total"] == 1
    assert get_all_data["data"]["skip"] == 0
    assert get_all_data["data"]["limit"] == 20
    assert get_all_data["data"]["has_more"] is False

    # GET BY ID

    response = client.get(
        f"/income/{income_id}",
        headers=headers,
    )

    assert response.status_code == 200

    get_data = response.json()

    assert get_data["success"] is True
    assert get_data["message"] == "Income retrieved successfully"
    assert get_data["data"]["title"] == "Monthly Salary"

    # UPDATE

    update_data = {
        "title": "Updated Monthly Salary",
        "amount": 55000,
        "description": "Updated salary",
        "income_date": "2026-01-01",
        "income_source": "Job",
        "category_id": category_id,
    }

    response = client.put(
        f"/income/{income_id}",
        json=update_data,
        headers=headers,
    )

    assert response.status_code == 200

    update_response = response.json()

    assert update_response["success"] is True
    assert update_response["message"] == "Income updated successfully"
    assert update_response["data"]["title"] == "Updated Monthly Salary"
    assert float(update_response["data"]["amount"]) == 55000.00

    # DELETE

    response = client.delete(
        f"/income/{income_id}",
        headers=headers,
    )

    assert response.status_code == 200

    delete_data = response.json()

    assert delete_data["success"] is True
    assert delete_data["message"] == "Income deleted successfully"
    assert delete_data["data"]["income_id"] == income_id

    # VERIFY DELETION

    response = client.get(
        f"/income/{income_id}",
        headers=headers,
    )

    assert response.status_code == 404


# ==========================================
# INVALID AMOUNT TESTS
# ==========================================

@pytest.mark.parametrize("amount", [-100, 0])
def test_income_rejects_invalid_amount(
    setup_income_test,
    amount
):

    client = setup_income_test["client"]
    headers = setup_income_test["headers"]
    category_id = setup_income_test["category_id"]

    income_data = {
        "title": "Invalid Income",
        "amount": amount,
        "description": "Testing invalid amount",
        "income_date": "2026-01-01",
        "income_source": "Job",
        "category_id": category_id,
    }

    response = client.post(
        "/income/",
        json=income_data,
        headers=headers,
    )

    assert response.status_code == 422


# ==========================================
# INVALID CATEGORY TEST
# ==========================================

def test_income_rejects_invalid_category(setup_income_test):

    client = setup_income_test["client"]
    headers = setup_income_test["headers"]

    income_data = {
        "title": "Invalid Category Income",
        "amount": 10000,
        "description": "Testing invalid category",
        "income_date": "2026-01-01",
        "income_source": "Job",
        "category_id": 9999,
    }

    response = client.post(
        "/income/",
        json=income_data,
        headers=headers,
    )

    assert response.status_code == 404


# ==========================================
# INCOME SEARCH TEST
# ==========================================

def test_income_search(setup_income_test):

    client = setup_income_test["client"]
    headers = setup_income_test["headers"]
    category_id = setup_income_test["category_id"]

    income_data = {
        "title": "Monthly Salary",
        "amount": 50000,
        "description": "January salary",
        "income_date": "2026-01-01",
        "income_source": "Job",
        "category_id": category_id,
    }

    client.post(
        "/income/",
        json=income_data,
        headers=headers,
    )

    response = client.get(
        "/income/?search=Salary",
        headers=headers,
    )

    assert response.status_code == 200

    data = response.json()["data"]

    assert data["total"] == 1
    assert data["items"][0]["title"] == "Monthly Salary"


# ==========================================
# INCOME CATEGORY FILTER TEST
# ==========================================

def test_income_category_filter(setup_income_test):

    client = setup_income_test["client"]
    headers = setup_income_test["headers"]
    category_id = setup_income_test["category_id"]

    income_data = {
        "title": "Monthly Salary",
        "amount": 50000,
        "description": "January salary",
        "income_date": "2026-01-01",
        "income_source": "Job",
        "category_id": category_id,
    }

    client.post(
        "/income/",
        json=income_data,
        headers=headers,
    )

    response = client.get(
        f"/income/?category_id={category_id}",
        headers=headers,
    )

    assert response.status_code == 200

    data = response.json()["data"]

    assert data["total"] == 1
    assert data["items"][0]["title"] == "Monthly Salary"


# ==========================================
# INCOME DATE FILTER TEST
# ==========================================

def test_income_date_filter(setup_income_test):

    client = setup_income_test["client"]
    headers = setup_income_test["headers"]
    category_id = setup_income_test["category_id"]

    income_data = {
        "title": "Monthly Salary",
        "amount": 50000,
        "description": "January salary",
        "income_date": "2026-01-15",
        "income_source": "Job",
        "category_id": category_id,
    }

    client.post(
        "/income/",
        json=income_data,
        headers=headers,
    )

    response = client.get(
        "/income/?date_from=2026-01-01&date_to=2026-01-31",
        headers=headers,
    )

    assert response.status_code == 200

    data = response.json()["data"]

    assert data["total"] == 1
    assert len(data["items"]) == 1


# ==========================================
# INCOME AMOUNT FILTER TEST
# ==========================================

def test_income_amount_filter(setup_income_test):

    client = setup_income_test["client"]
    headers = setup_income_test["headers"]
    category_id = setup_income_test["category_id"]

    income_data = {
        "title": "Monthly Salary",
        "amount": 50000,
        "description": "January salary",
        "income_date": "2026-01-01",
        "income_source": "Job",
        "category_id": category_id,
    }

    client.post(
        "/income/",
        json=income_data,
        headers=headers,
    )

    response = client.get(
        "/income/?min_amount=40000&max_amount=60000",
        headers=headers,
    )

    assert response.status_code == 200

    data = response.json()["data"]

    assert data["total"] == 1
    assert float(data["items"][0]["amount"]) == 50000.00


# ==========================================
# INVALID DATE RANGE TEST
# ==========================================

def test_income_rejects_invalid_date_range(setup_income_test):

    client = setup_income_test["client"]
    headers = setup_income_test["headers"]

    response = client.get(
        "/income/?date_from=2026-12-31&date_to=2026-01-01",
        headers=headers,
    )

    assert response.status_code == 400


# ==========================================
# INVALID AMOUNT RANGE TEST
# ==========================================

def test_income_rejects_invalid_amount_range(setup_income_test):

    client = setup_income_test["client"]
    headers = setup_income_test["headers"]

    response = client.get(
        "/income/?min_amount=60000&max_amount=10000",
        headers=headers,
    )

    assert response.status_code == 400






