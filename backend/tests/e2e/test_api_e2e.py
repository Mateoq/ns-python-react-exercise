import httpx
import pytest

BASE_URL = "http://localhost:8000"

@pytest.mark.anyio
async def test_read_transactions_e2e():
    """
    End-to-end test for the read_transactions API endpoint.
    This test makes a real HTTP request to the running service.
    """
    async with httpx.AsyncClient() as client:
        response = await client.get(f"{BASE_URL}/api/v1/transactions/")

    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
    # The database is seeded with 25 entries.
    # The default limit is 100, so we should get all 25.
    assert len(data) == 25
    assert "description" in data[0]
    assert "amount" in data[0]


@pytest.mark.anyio
async def test_transaction_grid_e2e():
    """Test the grid response, server-side sorting, pagination, and validation."""
    async with httpx.AsyncClient() as client:
        response = await client.get(f"{BASE_URL}/api/v1/transactions/grid")
        sorted_response = await client.get(
            f"{BASE_URL}/api/v1/transactions/grid?page=2&size=10&sort_by=amount&sort_order=asc"
        )
        invalid_response = await client.get(
            f"{BASE_URL}/api/v1/transactions/grid?sort_by=invalid"
        )

    assert response.status_code == 200
    data = response.json()
    assert data["total"] == 25
    assert len(data["items"]) == 10
    assert data["items"][0]["description"] == "Groceries"
    assert data["items"][0]["category"] == "Food"
    assert data["items"][0]["tags"] == ["essential", "personal"]
    assert data["items"][1]["tags"] == []

    assert sorted_response.status_code == 200
    sorted_data = sorted_response.json()
    amounts = [item["amount"] for item in sorted_data["items"]]
    assert sorted_data["total"] == 25
    assert len(sorted_data["items"]) == 10
    assert amounts == sorted(amounts)
    assert sorted_data["items"][0]["description"] == "Gift"

    assert invalid_response.status_code == 422
