
from app.schemas.common import APIResponse


def test_api_response_schema():

    response = APIResponse[dict](
        success=True,
        message="Expense retrieved successfully",
        data={
            "id": 1,
            "title": "Groceries",
            "amount": "1500.00"
        }
    )

    assert response.success is True
    assert response.message == "Expense retrieved successfully"
    assert response.data["id"] == 1


def test_api_response_without_data():

    response = APIResponse[dict](
        success=True,
        message="Operation completed successfully"
    )

    assert response.success is True
    assert response.data is None
