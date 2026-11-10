import unittest
from datetime import UTC, datetime

from fastapi import HTTPException
from fastapi.testclient import TestClient

from app.main import app
from app.routes.customers import get_customer_service
from app.schemas.customer import (
    CustomerCreateRequest,
    CustomerOrderHistoryResponse,
    CustomerOrderResponse,
    CustomerResponse,
    CustomerUpdateRequest,
)


def customer(customer_id: int, email: str, full_name: str = "Customer Name") -> CustomerResponse:
    return CustomerResponse(
        customer_id=customer_id,
        full_name=full_name,
        email=email,
        phone="0900000000",
        city="Hanoi",
        created_at=datetime(2026, 1, 1, tzinfo=UTC),
    )


class FakeCustomerService:
    customers = {
        1: customer(1, "first@example.test", "First Customer"),
        2: customer(2, "second@example.test", "Second Customer"),
        3: customer(3, "empty@example.test", "No Orders"),
    }

    def create_customer(self, request: CustomerCreateRequest) -> CustomerResponse:
        if request.email == "first@example.test":
            raise HTTPException(status_code=409, detail="Email already exists")
        return customer(5001, request.email, request.full_name).model_copy(
            update={"phone": request.phone, "city": request.city}
        )

    def update_customer(self, customer_id: int, request: CustomerUpdateRequest) -> CustomerResponse:
        original = self.customers.get(customer_id)
        if original is None:
            raise HTTPException(status_code=404, detail="Customer not found")
        changes = request.model_dump(exclude_unset=True)
        if changes.get("email") == "second@example.test" and customer_id != 2:
            raise HTTPException(status_code=409, detail="Email already exists")
        return original.model_copy(update=changes)

    def get_customer(self, customer_id: int) -> CustomerResponse:
        result = self.customers.get(customer_id)
        if result is None:
            raise HTTPException(status_code=404, detail="Customer not found")
        return result

    def get_customer_orders(self, customer_id: int) -> CustomerOrderHistoryResponse:
        if customer_id not in self.customers:
            raise HTTPException(status_code=404, detail="Customer not found")
        items = []
        if customer_id == 1:
            items = [
                CustomerOrderResponse(
                    order_id=101,
                    ordered_at=datetime(2026, 2, 1, tzinfo=UTC),
                    status="COMPLETED",
                    total_vnd=300_000,
                )
            ]
        return CustomerOrderHistoryResponse(customer_id=customer_id, items=items)


class CustomerRouteTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        app.dependency_overrides[get_customer_service] = FakeCustomerService
        cls.client = TestClient(app)

    @classmethod
    def tearDownClass(cls):
        app.dependency_overrides.pop(get_customer_service, None)

    def test_create_customer_and_generated_id(self):
        response = self.client.post(
            "/api/customers",
            json={
                "full_name": "New Customer",
                "email": "new@example.test",
                "phone": "0912345678",
                "city": "Da Nang",
            },
        )
        self.assertEqual(response.status_code, 201)
        self.assertEqual(response.json()["customer_id"], 5001)
        self.assertEqual(response.json()["city"], "Da Nang")
        self.assertEqual(
            self.client.post(
                "/api/customers",
                json={
                    "customer_id": 1,
                    "full_name": "Rejected ID",
                    "email": "rejected-id@example.test",
                    "phone": "1",
                    "city": "Hanoi",
                },
            ).status_code,
            422,
        )

    def test_create_duplicate_and_invalid_customer(self):
        duplicate = self.client.post(
            "/api/customers",
            json={"full_name": "Duplicate", "email": "first@example.test", "phone": "1", "city": "Hanoi"},
        )
        self.assertEqual(duplicate.status_code, 409)
        for payload in (
            {"full_name": "   ", "email": "blank@example.test", "phone": "1", "city": "Hanoi"},
            {"full_name": "Missing"},
        ):
            self.assertEqual(self.client.post("/api/customers", json=payload).status_code, 422)

    def test_get_customer_profile_and_not_found(self):
        response = self.client.get("/api/customers/1")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json(), {
            "customer_id": 1,
            "full_name": "First Customer",
            "email": "first@example.test",
            "phone": "0900000000",
            "city": "Hanoi",
            "created_at": "2026-01-01T00:00:00Z",
        })
        self.assertEqual(self.client.get("/api/customers/999").status_code, 404)
        self.assertEqual(self.client.get("/api/customers/0").status_code, 422)
        self.assertEqual(self.client.get("/api/customers/not-an-id").status_code, 422)

    def test_update_customer_partial_own_email_and_errors(self):
        updated = self.client.patch("/api/customers/1", json={"city": "Ho Chi Minh City"})
        self.assertEqual(updated.status_code, 200)
        self.assertEqual(updated.json()["city"], "Ho Chi Minh City")
        self.assertEqual(updated.json()["full_name"], "First Customer")
        own_email = self.client.patch("/api/customers/1", json={"email": "first@example.test"})
        self.assertEqual(own_email.status_code, 200)
        self.assertEqual(self.client.patch("/api/customers/1", json={"email": "second@example.test"}).status_code, 409)
        self.assertEqual(self.client.patch("/api/customers/999", json={"city": "Hue"}).status_code, 404)
        self.assertEqual(self.client.patch("/api/customers/1", json={}).status_code, 422)
        self.assertEqual(self.client.patch("/api/customers/1", json={"customer_id": 2}).status_code, 422)

    def test_customer_order_history_and_empty_history(self):
        history = self.client.get("/api/customers/1/orders")
        self.assertEqual(history.status_code, 200)
        self.assertEqual(history.json()["customer_id"], 1)
        self.assertEqual(history.json()["items"][0]["order_id"], 101)
        self.assertEqual(self.client.get("/api/customers/3/orders").json()["items"], [])
        self.assertEqual(self.client.get("/api/customers/999/orders").status_code, 404)


if __name__ == "__main__":
    unittest.main()
