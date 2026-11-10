import threading
import unittest
from datetime import UTC, datetime
from datetime import date
from uuid import uuid4

from fastapi import HTTPException
from fastapi.testclient import TestClient

from app.core.database import close_db_pool, get_db_connection, init_db_pool
from app.main import app
from app.routes.orders import get_order_service
from app.schemas.order import OrderCreateRequest, OrderItemResponse, OrderResponse
from app.services.order_service import OrderService


class FakeOrderService:
    def __init__(self) -> None:
        self.stock = {10: 10, 20: 6, 30: 0}
        self.prices = {10: 100_000, 20: 250_000, 30: 1}
        self.order_count = 0

    def create_order(self, request: OrderCreateRequest) -> OrderResponse:
        if request.customer_id != 1:
            raise HTTPException(status_code=404, detail="Customer not found")
        quantities: dict[int, int] = {}
        for item in request.items:
            quantities[item.product_id] = quantities.get(item.product_id, 0) + item.quantity
        for product_id in quantities:
            if product_id not in self.stock:
                raise HTTPException(status_code=404, detail=f"Product not found: {product_id}")
            if self.stock[product_id] < quantities[product_id]:
                raise HTTPException(status_code=409, detail=f"Insufficient stock for product {product_id}")
        items = [
            OrderItemResponse(
                product_id=product_id,
                quantity=quantity,
                unit_price_vnd=self.prices[product_id],
                line_total_vnd=quantity * self.prices[product_id],
            )
            for product_id, quantity in sorted(quantities.items())
        ]
        for item in items:
            self.stock[item.product_id] -= item.quantity
        self.order_count += 1
        return OrderResponse(
            order_id=7000 + self.order_count,
            customer_id=request.customer_id,
            ordered_at=datetime(2026, 1, 1, tzinfo=UTC),
            status="COMPLETED",
            total_vnd=sum(item.line_total_vnd for item in items),
            items=items,
        )


class OrderRouteTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.service = FakeOrderService()
        app.dependency_overrides[get_order_service] = lambda: cls.service
        cls.client = TestClient(app)

    @classmethod
    def tearDownClass(cls):
        app.dependency_overrides.pop(get_order_service, None)

    def test_create_multi_item_order_uses_server_prices_and_deducts_stock(self):
        response = self.client.post(
            "/api/orders",
            json={"customer_id": 1, "items": [{"product_id": 10, "quantity": 2}, {"product_id": 20, "quantity": 3}]},
        )
        self.assertEqual(response.status_code, 201)
        body = response.json()
        self.assertEqual(body["status"], "COMPLETED")
        self.assertEqual(body["total_vnd"], 950_000)
        self.assertEqual(body["items"][0], {"product_id": 10, "quantity": 2, "unit_price_vnd": 100_000, "line_total_vnd": 200_000})
        self.assertEqual(self.service.stock[10], 8)
        self.assertEqual(self.service.stock[20], 3)

    def test_duplicate_products_are_aggregated_into_one_line(self):
        response = self.client.post(
            "/api/orders",
            json={"customer_id": 1, "items": [{"product_id": 10, "quantity": 2}, {"product_id": 10, "quantity": 3}]},
        )
        self.assertEqual(response.status_code, 201)
        self.assertEqual(response.json()["items"], [{"product_id": 10, "quantity": 5, "unit_price_vnd": 100_000, "line_total_vnd": 500_000}])

    def test_missing_customer_product_and_insufficient_stock_leave_order_count_unchanged(self):
        before = self.service.order_count
        for payload, expected_status in (
            ({"customer_id": 999, "items": [{"product_id": 10, "quantity": 1}]}, 404),
            ({"customer_id": 1, "items": [{"product_id": 999, "quantity": 1}]}, 404),
            ({"customer_id": 1, "items": [{"product_id": 20, "quantity": 4}]}, 409),
        ):
            self.assertEqual(self.client.post("/api/orders", json=payload).status_code, expected_status)
        self.assertEqual(self.service.order_count, before)
        self.assertEqual(self.service.stock[20], 3)

    def test_request_validation_rejects_invalid_and_client_owned_fields(self):
        for payload in (
            {"customer_id": 1, "items": []},
            {"customer_id": 1, "items": [{"product_id": 10, "quantity": 0}]},
            {"customer_id": 1, "items": [{"product_id": 10, "quantity": -1}]},
            {"customer_id": 1, "total_vnd": 1, "items": [{"product_id": 10, "quantity": 1}]},
            {"customer_id": 1, "items": [{"product_id": 10, "quantity": 1, "unit_price_vnd": 1}]},
        ):
            self.assertEqual(self.client.post("/api/orders", json=payload).status_code, 422)


class OrderDatabaseIntegrationTests(unittest.TestCase):
    """Disposable records exercise the actual transaction and row-lock behavior."""

    @classmethod
    def setUpClass(cls):
        init_db_pool()
        cls.token = uuid4().hex
        with get_db_connection() as connection:
            with connection.cursor() as cursor:
                cursor.execute(
                    "INSERT INTO customers (full_name, email, phone, city, created_at) VALUES (%s, %s, %s, %s, NOW()) RETURNING customer_id",
                    ("FR07 Test Customer", f"fr07-{cls.token}@example.test", "0", "Test"),
                )
                cls.customer_id = cursor.fetchone()[0]
                cursor.execute("SELECT category_id FROM categories ORDER BY category_id LIMIT 1")
                category_id = cursor.fetchone()[0]
                cursor.execute(
                    "INSERT INTO products (category_id, sku, name, price_vnd, stock_qty, created_at) VALUES (%s, %s, %s, %s, %s, NOW()) RETURNING product_id",
                    (category_id, f"FR07-{cls.token}", "FR07 Transaction Product", 101_000, 5),
                )
                cls.product_id = cursor.fetchone()[0]

    @classmethod
    def tearDownClass(cls):
        with get_db_connection() as connection:
            with connection.cursor() as cursor:
                cursor.execute("DELETE FROM order_items WHERE order_id IN (SELECT order_id FROM orders WHERE customer_id = %s)", (cls.customer_id,))
                cursor.execute("DELETE FROM orders WHERE customer_id = %s", (cls.customer_id,))
                cursor.execute("DELETE FROM products WHERE product_id = %s", (cls.product_id,))
                cursor.execute("DELETE FROM customers WHERE customer_id = %s", (cls.customer_id,))
        close_db_pool()

    def test_real_transaction_rolls_back_insufficient_stock_and_concurrent_requests_cannot_oversell(self):
        service = OrderService()
        with self.assertRaises(HTTPException) as insufficient:
            service.create_order(OrderCreateRequest(customer_id=self.customer_id, items=[{"product_id": self.product_id, "quantity": 6}]))
        self.assertEqual(insufficient.exception.status_code, 409)
        with get_db_connection() as connection:
            with connection.cursor() as cursor:
                cursor.execute("SELECT stock_qty FROM products WHERE product_id = %s", (self.product_id,))
                self.assertEqual(cursor.fetchone()[0], 5)
                cursor.execute("SELECT COUNT(*) FROM orders WHERE customer_id = %s", (self.customer_id,))
                self.assertEqual(cursor.fetchone()[0], 0)

        outcomes: list[int] = []
        start = threading.Barrier(2)

        def submit() -> None:
            start.wait()
            try:
                service.create_order(OrderCreateRequest(customer_id=self.customer_id, items=[{"product_id": self.product_id, "quantity": 3}]))
                outcomes.append(201)
            except HTTPException as error:
                outcomes.append(error.status_code)

        threads = [threading.Thread(target=submit), threading.Thread(target=submit)]
        for thread in threads:
            thread.start()
        for thread in threads:
            thread.join()
        self.assertEqual(sorted(outcomes), [201, 409])
        with get_db_connection() as connection:
            with connection.cursor() as cursor:
                cursor.execute("SELECT stock_qty FROM products WHERE product_id = %s", (self.product_id,))
                self.assertEqual(cursor.fetchone()[0], 2)
                cursor.execute("SELECT COUNT(*) FROM orders WHERE customer_id = %s", (self.customer_id,))
                self.assertEqual(cursor.fetchone()[0], 1)

    def test_z_order_search_filters_date_boundaries_and_historical_detail(self):
        created_ids: dict[str, int] = {}
        with get_db_connection() as connection:
            with connection.cursor() as cursor:
                for label, ordered_at, order_status in (
                    ("lower", "2026-01-15T00:00:00+00:00", "COMPLETED"),
                    ("inside", "2026-01-15T12:00:00+00:00", "PENDING"),
                    ("upper", "2026-01-16T00:00:00+00:00", "CANCELLED"),
                ):
                    cursor.execute(
                        "INSERT INTO orders (customer_id, ordered_at, status, total_vnd) "
                        "VALUES (%s, %s, %s, %s) RETURNING order_id",
                        (self.customer_id, ordered_at, order_status, 202_000),
                    )
                    order_id = cursor.fetchone()[0]
                    created_ids[label] = order_id
                    cursor.execute(
                        "INSERT INTO order_items (order_id, product_id, quantity, unit_price_vnd, line_total_vnd) "
                        "VALUES (%s, %s, %s, %s, %s)",
                        (order_id, self.product_id, 2, 101_000, 202_000),
                    )
                cursor.execute("UPDATE products SET price_vnd = 303000 WHERE product_id = %s", (self.product_id,))

        service = OrderService()
        first_page = service.list_orders(
            page=1, page_size=20, status_filter=None, customer_id=None,
            start_date=None, end_date=None,
        )
        second_page = service.list_orders(
            page=2, page_size=20, status_filter=None, customer_id=None,
            start_date=None, end_date=None,
        )
        self.assertEqual(first_page.pagination.page_size, 20)
        self.assertGreater(first_page.pagination.total_items, 20)
        self.assertNotEqual(first_page.items[-1].order_id, second_page.items[0].order_id)
        page_boundary = [first_page.items[-1], second_page.items[0]]
        self.assertGreaterEqual(
            (page_boundary[0].ordered_at, page_boundary[0].order_id),
            (page_boundary[1].ordered_at, page_boundary[1].order_id),
        )
        self.assertTrue(all(hasattr(item, "customer") for item in first_page.items))

        status_only = service.list_orders(
            page=1, page_size=100, status_filter="COMPLETED", customer_id=None,
            start_date=None, end_date=None,
        )
        self.assertTrue(all(item.status == "COMPLETED" for item in status_only.items))
        customer_only = service.list_orders(
            page=1, page_size=100, status_filter=None, customer_id=self.customer_id,
            start_date=None, end_date=None,
        )
        self.assertTrue(all(item.customer.customer_id == self.customer_id for item in customer_only.items))
        start_only = service.list_orders(
            page=1, page_size=100, status_filter=None, customer_id=None,
            start_date=date(2026, 1, 15), end_date=date(2026, 1, 15),
        )
        self.assertIn(created_ids["lower"], [item.order_id for item in start_only.items])
        end_only = service.list_orders(
            page=1, page_size=100, status_filter=None, customer_id=None,
            start_date=date(2026, 1, 15), end_date=date(2026, 1, 15),
        )
        self.assertIn(created_ids["lower"], [item.order_id for item in end_only.items])
        self.assertNotIn(created_ids["upper"], [item.order_id for item in end_only.items])

        matched = service.list_orders(
            page=1, page_size=20, status_filter="COMPLETED", customer_id=self.customer_id,
            start_date=date(2026, 1, 15), end_date=date(2026, 1, 15),
        )
        self.assertEqual([item.order_id for item in matched.items], [created_ids["lower"]])
        self.assertEqual(matched.pagination.total_items, 1)
        self.assertEqual(service.list_orders(
            page=1, page_size=20, status_filter="PENDING", customer_id=self.customer_id,
            start_date=date(2026, 1, 15), end_date=date(2026, 1, 15),
        ).items[0].order_id, created_ids["inside"])
        self.assertEqual(service.list_orders(
            page=1, page_size=20, status_filter="CANCELLED", customer_id=self.customer_id,
            start_date=date(2026, 1, 16), end_date=date(2026, 1, 16),
        ).items[0].order_id, created_ids["upper"])
        self.assertEqual(service.list_orders(
            page=1, page_size=20, status_filter="COMPLETED", customer_id=self.customer_id + 999999,
            start_date=date(2026, 1, 15), end_date=date(2026, 1, 15),
        ).pagination.total_items, 0)

        detail = service.get_order(created_ids["lower"])
        self.assertEqual(detail.customer.customer_id, self.customer_id)
        self.assertEqual(detail.items[0].product.product_id, self.product_id)
        self.assertEqual(detail.items[0].quantity, 2)
        self.assertEqual(detail.items[0].unit_price_vnd, 101_000)
        self.assertEqual(detail.items[0].line_total_vnd, 202_000)

        client = TestClient(app)
        list_response = client.get("/api/orders", params={
            "page": 1, "page_size": 2, "customer_id": self.customer_id,
            "start_date": "2026-01-15", "end_date": "2026-01-15",
        })
        self.assertEqual(list_response.status_code, 200)
        self.assertEqual(list_response.json()["pagination"]["total_items"], 2)
        self.assertNotIn("items", list_response.json()["items"][0])
        self.assertEqual(client.get(f"/api/orders/{created_ids['lower']}").status_code, 200)
        self.assertEqual(client.get("/api/orders/2147483647").status_code, 404)
        self.assertEqual(client.get("/api/orders?status=COMPLETED%27%20OR%201%3D1--").status_code, 422)
        self.assertEqual(client.get("/api/orders?page=0").status_code, 422)
        self.assertEqual(client.get("/api/orders?page_size=101").status_code, 422)
        self.assertEqual(client.get("/api/orders?start_date=2026-01-16&end_date=2026-01-15").status_code, 422)


if __name__ == "__main__":
    unittest.main()
