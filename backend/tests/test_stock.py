import threading
import unittest
from datetime import UTC, datetime
from uuid import uuid4

from fastapi import HTTPException
from fastapi.testclient import TestClient
from psycopg.errors import CheckViolation

from app.core.database import close_db_pool, get_db_connection, init_db_pool
from app.main import app
from app.repositories.stock_repository import StockRepository
from app.routes.stock import get_stock_service
from app.schemas.stock import StockAdjustmentRequest, StockReceiptRequest
from app.services.stock_service import StockService


class FailingInsertRepository(StockRepository):
    def create_receipt(self, connection, **kwargs):
        # Force the real CHECK constraint to fail after the product UPDATE.
        with connection.cursor() as cursor:
            cursor.execute(
                """
                INSERT INTO stock_movements
                    (product_id, occurred_at, movement_type, quantity,
                     stock_before, stock_after, reference_code)
                VALUES (%s, NOW(), 'RECEIPT', %s, %s, %s, %s)
                """,
                (
                    kwargs["product_id"], kwargs["quantity"], kwargs["stock_before"],
                    kwargs["stock_before"], kwargs["reference_code"],
                ),
            )


class FailingUpdateRepository(StockRepository):
    def update_stock(self, connection, *, product_id, stock_after):
        raise RuntimeError("simulated product update failure")


class FailingAdjustmentInsertRepository(StockRepository):
    def create_adjustment(self, connection, **kwargs):
        with connection.cursor() as cursor:
            cursor.execute(
                """
                INSERT INTO stock_movements
                    (product_id, occurred_at, movement_type, quantity,
                     stock_before, stock_after, reference_code)
                VALUES (%s, NOW(), %s, %s, %s, %s, %s)
                """,
                (
                    kwargs["product_id"], kwargs["movement_type"], kwargs["quantity"],
                    kwargs["stock_before"], kwargs["stock_before"], kwargs["reference_code"],
                ),
            )


class StockReceiptIntegrationTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        init_db_pool()
        cls.token = uuid4().hex
        with get_db_connection() as connection:
            with connection.cursor() as cursor:
                cursor.execute("SELECT category_id FROM categories ORDER BY category_id LIMIT 1")
                category_id = cursor.fetchone()[0]
                cursor.execute(
                    "INSERT INTO products (category_id, sku, name, price_vnd, stock_qty, created_at) "
                    "VALUES (%s, %s, %s, %s, %s, NOW()) RETURNING product_id",
                    (category_id, f"FR09-{cls.token}", "FR09 Receipt Integration Product", 12_000, 10),
                )
                cls.product_id = cursor.fetchone()[0]

    @classmethod
    def tearDownClass(cls):
        app.dependency_overrides.pop(get_stock_service, None)
        with get_db_connection() as connection:
            with connection.cursor() as cursor:
                cursor.execute("DELETE FROM stock_movements WHERE product_id = %s", (cls.product_id,))
                cursor.execute("DELETE FROM products WHERE product_id = %s", (cls.product_id,))
        close_db_pool()

    def setUp(self):
        with get_db_connection() as connection:
            with connection.cursor() as cursor:
                cursor.execute("DELETE FROM stock_movements WHERE product_id = %s", (self.product_id,))
                cursor.execute("UPDATE products SET stock_qty = 10 WHERE product_id = %s", (self.product_id,))

    def _state(self):
        with get_db_connection() as connection:
            with connection.cursor() as cursor:
                cursor.execute("SELECT stock_qty FROM products WHERE product_id = %s", (self.product_id,))
                stock_qty = cursor.fetchone()[0]
                cursor.execute(
                    "SELECT movement_id, movement_type, quantity, stock_before, stock_after, reference_code "
                    "FROM stock_movements WHERE product_id = %s ORDER BY movement_id",
                    (self.product_id,),
                )
                movements = cursor.fetchall()
        return stock_qty, movements

    def test_receipt_api_updates_stock_and_inserts_consistent_movement(self):
        app.dependency_overrides[get_stock_service] = lambda: StockService()
        response = TestClient(app).post(
            "/api/stock/receipts",
            json={"product_id": self.product_id, "quantity": 7},
        )
        self.assertEqual(response.status_code, 201)
        body = response.json()
        self.assertEqual(body["product_id"], self.product_id)
        self.assertEqual(body["quantity"], 7)
        self.assertEqual(body["stock_before"], 10)
        self.assertEqual(body["stock_after"], 17)
        stock_qty, movements = self._state()
        self.assertEqual(stock_qty, 17)
        self.assertEqual(len(movements), 1)
        self.assertEqual(movements[0][1:5], ("RECEIPT", 7, 10, 17))
        self.assertTrue(movements[0][5].startswith("RECEIPT-"))

    def test_invalid_payload_and_client_owned_fields_return_422(self):
        client = TestClient(app)
        for payload in (
            {"product_id": self.product_id, "quantity": 0},
            {"product_id": self.product_id, "quantity": -1},
            {"product_id": self.product_id, "quantity": 1.5},
            {"product_id": self.product_id, "quantity": True},
            {"product_id": "bad", "quantity": 1},
            {"product_id": self.product_id},
            {"product_id": self.product_id, "quantity": 1, "movement_type": "ADJUST_IN"},
            {"product_id": self.product_id, "quantity": 1, "stock_before": 0},
            {"product_id": self.product_id, "quantity": 1, "movement_id": 1},
            {"product_id": self.product_id, "quantity": 1, "stock_qty": 999},
        ):
            self.assertEqual(client.post("/api/stock/receipts", json=payload).status_code, 422)
        self.assertEqual(self._state(), (10, []))

    def test_missing_product_returns_404(self):
        with self.assertRaises(HTTPException) as error:
            StockService().receive_stock(StockReceiptRequest(product_id=2_147_483_647, quantity=1))
        self.assertEqual(error.exception.status_code, 404)
        self.assertEqual(self._state(), (10, []))

    def test_adjustment_api_in_and_out_store_correct_movement_data(self):
        app.dependency_overrides[get_stock_service] = lambda: StockService()
        response = TestClient(app).post(
            "/api/stock/adjustments",
            json={"product_id": self.product_id, "adjustment_type": "ADJUST_IN", "quantity": 5},
        )
        self.assertEqual(response.status_code, 201)
        self.assertEqual(response.json()["adjustment_type"], "ADJUST_IN")
        self.assertEqual((response.json()["stock_before"], response.json()["stock_after"]), (10, 15))

        out = StockService().adjust_stock(StockAdjustmentRequest(
            product_id=self.product_id, adjustment_type="ADJUST_OUT", quantity=4,
        ))
        self.assertEqual((out.stock_before, out.stock_after), (15, 11))
        stock_qty, movements = self._state()
        self.assertEqual(stock_qty, 11)
        self.assertEqual(len(movements), 2)
        self.assertEqual([(row[1], row[2], row[3], row[4]) for row in movements], [
            ("ADJUST_IN", 5, 10, 15), ("ADJUST_OUT", 4, 15, 11),
        ])

    def test_adjustment_validation_rejects_invalid_types_and_client_owned_values(self):
        client = TestClient(app)
        invalid_payloads = (
            {"product_id": self.product_id, "adjustment_type": "RECEIPT", "quantity": 1},
            {"product_id": self.product_id, "adjustment_type": "ADJUST_OUT"},
            {"product_id": self.product_id, "adjustment_type": "ADJUST_IN", "quantity": 0},
            {"product_id": self.product_id, "adjustment_type": "ADJUST_IN", "quantity": -1},
            {"product_id": self.product_id, "adjustment_type": "ADJUST_IN", "quantity": 1.2},
            {"product_id": self.product_id, "adjustment_type": "ADJUST_IN", "quantity": 1, "movement_id": 8},
            {"product_id": self.product_id, "adjustment_type": "ADJUST_IN", "quantity": 1, "stock_before": 0},
            {"product_id": self.product_id, "adjustment_type": "ADJUST_IN", "quantity": 1, "stock_after": 999},
            {"product_id": self.product_id, "adjustment_type": "ADJUST_IN", "quantity": 1, "occurred_at": "2026-01-01T00:00:00Z"},
            {"product_id": self.product_id, "adjustment_type": "ADJUST_IN", "quantity": 1, "reference_code": "forged"},
            {"product_id": self.product_id, "adjustment_type": "ADJUST_IN", "quantity": 1, "stock_qty": 999},
        )
        for payload in invalid_payloads:
            self.assertEqual(client.post("/api/stock/adjustments", json=payload).status_code, 422)
        self.assertEqual(self._state(), (10, []))

    def test_adjust_out_cannot_make_stock_negative(self):
        with self.assertRaises(HTTPException) as error:
            StockService().adjust_stock(StockAdjustmentRequest(
                product_id=self.product_id, adjustment_type="ADJUST_OUT", quantity=11,
            ))
        self.assertEqual(error.exception.status_code, 409)
        self.assertEqual(self._state(), (10, []))

    def test_adjust_in_rejects_integer_overflow(self):
        with get_db_connection() as connection:
            with connection.cursor() as cursor:
                cursor.execute("UPDATE products SET stock_qty = 2147483647 WHERE product_id = %s", (self.product_id,))
        with self.assertRaises(HTTPException) as error:
            StockService().adjust_stock(StockAdjustmentRequest(
                product_id=self.product_id, adjustment_type="ADJUST_IN", quantity=1,
            ))
        self.assertEqual(error.exception.status_code, 422)
        self.assertEqual(self._state(), (2_147_483_647, []))

    def test_adjustment_insert_failure_rolls_back_stock_update(self):
        with self.assertRaises(CheckViolation):
            StockService(FailingAdjustmentInsertRepository()).adjust_stock(StockAdjustmentRequest(
                product_id=self.product_id, adjustment_type="ADJUST_IN", quantity=4,
            ))
        self.assertEqual(self._state(), (10, []))

    def test_adjustment_update_failure_does_not_create_movement(self):
        with self.assertRaisesRegex(RuntimeError, "simulated product update failure"):
            StockService(FailingUpdateRepository()).adjust_stock(StockAdjustmentRequest(
                product_id=self.product_id, adjustment_type="ADJUST_OUT", quantity=4,
            ))
        self.assertEqual(self._state(), (10, []))

    def test_concurrent_in_and_out_adjustments_preserve_both_updates(self):
        barrier = threading.Barrier(2)
        errors: list[BaseException] = []

        def adjust(kind: str, quantity: int) -> None:
            try:
                barrier.wait()
                StockService().adjust_stock(StockAdjustmentRequest(
                    product_id=self.product_id, adjustment_type=kind, quantity=quantity,
                ))
            except BaseException as error:
                errors.append(error)

        threads = [
            threading.Thread(target=adjust, args=("ADJUST_OUT", 8)),
            threading.Thread(target=adjust, args=("ADJUST_IN", 3)),
        ]
        for thread in threads:
            thread.start()
        for thread in threads:
            thread.join()

        self.assertEqual(errors, [])
        stock_qty, movements = self._state()
        self.assertEqual(stock_qty, 5)
        self.assertEqual(len(movements), 2)
        transitions = {(row[1], row[3], row[4]) for row in movements}
        self.assertIn(transitions, (
            {("ADJUST_OUT", 10, 2), ("ADJUST_IN", 2, 5)},
            {("ADJUST_IN", 10, 13), ("ADJUST_OUT", 13, 5)},
        ))

    def test_receipt_rejects_integer_stock_overflow(self):
        with get_db_connection() as connection:
            with connection.cursor() as cursor:
                cursor.execute(
                    "UPDATE products SET stock_qty = 2147483647 WHERE product_id = %s",
                    (self.product_id,),
                )
        with self.assertRaises(HTTPException) as error:
            StockService().receive_stock(StockReceiptRequest(product_id=self.product_id, quantity=1))
        self.assertEqual(error.exception.status_code, 422)
        self.assertEqual(self._state(), (2_147_483_647, []))

    def test_movement_insert_failure_rolls_back_stock_update(self):
        with self.assertRaises(CheckViolation):
            StockService(FailingInsertRepository()).receive_stock(
                StockReceiptRequest(product_id=self.product_id, quantity=4)
            )
        self.assertEqual(self._state(), (10, []))

    def test_product_update_failure_does_not_create_movement(self):
        with self.assertRaisesRegex(RuntimeError, "simulated product update failure"):
            StockService(FailingUpdateRepository()).receive_stock(
                StockReceiptRequest(product_id=self.product_id, quantity=4)
            )
        self.assertEqual(self._state(), (10, []))

    def test_concurrent_receipts_use_row_lock_and_preserve_both_updates(self):
        barrier = threading.Barrier(2)
        errors: list[BaseException] = []

        def receive(quantity: int) -> None:
            try:
                barrier.wait()
                StockService().receive_stock(
                    StockReceiptRequest(product_id=self.product_id, quantity=quantity)
                )
            except BaseException as error:
                errors.append(error)

        threads = [threading.Thread(target=receive, args=(4,)), threading.Thread(target=receive, args=(7,))]
        for thread in threads:
            thread.start()
        for thread in threads:
            thread.join()

        self.assertEqual(errors, [])
        stock_qty, movements = self._state()
        self.assertEqual(stock_qty, 21)
        self.assertEqual(len(movements), 2)
        self.assertEqual(sum(row[2] for row in movements), 11)
        self.assertEqual(len({row[5] for row in movements}), 2)
        by_stock_before = sorted(movements, key=lambda row: row[3])
        self.assertEqual(by_stock_before[0][3], 10)
        self.assertEqual(by_stock_before[0][4], by_stock_before[1][3])
        self.assertEqual(by_stock_before[1][4], 21)
        self.assertEqual(by_stock_before[0][4] - by_stock_before[0][3], by_stock_before[0][2])
        self.assertEqual(by_stock_before[1][4] - by_stock_before[1][3], by_stock_before[1][2])

    def test_movement_history_filters_timezone_pagination_and_validation(self):
        moments = [
            datetime(2099, 4, 4, 16, 59, 59, 999999, tzinfo=UTC),
            datetime(2099, 4, 4, 17, 0, 0, tzinfo=UTC),
            datetime(2099, 4, 4, 17, 0, 0, tzinfo=UTC),
            datetime(2099, 4, 5, 16, 59, 59, 999999, tzinfo=UTC),
            datetime(2099, 4, 5, 17, 0, 0, tzinfo=UTC),
        ]
        definitions = [
            ("RECEIPT", 2, 10, 12, "FR11-BOUNDARY-BEFORE"),
            ("ADJUST_IN", 3, 10, 13, "FR11-BOUNDARY-START"),
            ("ADJUST_OUT", 2, 10, 8, "FR11-SAME-TIME-SECOND"),
            ("RECEIPT", 4, 8, 12, "FR11-BOUNDARY-END"),
            ("ADJUST_IN", 1, 12, 13, "FR11-BOUNDARY-AFTER"),
        ]
        movement_ids: list[int] = []
        with get_db_connection() as connection:
            with connection.cursor() as cursor:
                for occurred_at, (movement_type, quantity, stock_before, stock_after, reference_code) in zip(moments, definitions):
                    cursor.execute(
                        "INSERT INTO stock_movements "
                        "(product_id, occurred_at, movement_type, quantity, stock_before, stock_after, reference_code) "
                        "VALUES (%s, %s, %s, %s, %s, %s, %s) RETURNING movement_id",
                        (self.product_id, occurred_at, movement_type, quantity, stock_before, stock_after, reference_code),
                    )
                    movement_ids.append(cursor.fetchone()[0])

        client = TestClient(app)
        product_only = client.get("/api/stock/movements", params={"product_id": self.product_id, "page_size": 20})
        self.assertEqual(product_only.status_code, 200)
        self.assertEqual(product_only.json()["pagination"]["total_items"], 5)
        product_items = product_only.json()["items"]
        self.assertEqual([item["movement_id"] for item in product_items], [movement_ids[4], movement_ids[3], movement_ids[2], movement_ids[1], movement_ids[0]])
        self.assertEqual(product_items[2]["movement_type"], "ADJUST_OUT")
        self.assertEqual((product_items[2]["quantity"], product_items[2]["stock_before"], product_items[2]["stock_after"]), (2, 10, 8))
        self.assertEqual((product_items[2]["sku"], product_items[2]["name"]), (f"FR09-{self.token}", "FR09 Receipt Integration Product"))

        all_page1 = client.get("/api/stock/movements", params={"page": 1, "page_size": 2}).json()
        all_page2 = client.get("/api/stock/movements", params={"page": 2, "page_size": 2}).json()
        self.assertGreater(all_page1["pagination"]["total_items"], 2)
        self.assertEqual([item["movement_id"] for item in all_page1["items"]], movement_ids[4:2:-1])
        self.assertGreaterEqual(
            (all_page1["items"][-1]["occurred_at"], all_page1["items"][-1]["movement_id"]),
            (all_page2["items"][0]["occurred_at"], all_page2["items"][0]["movement_id"]),
        )

        first_page = client.get("/api/stock/movements", params={"product_id": self.product_id, "page": 1, "page_size": 2}).json()
        second_page = client.get("/api/stock/movements", params={"product_id": self.product_id, "page": 2, "page_size": 2}).json()
        self.assertEqual([item["movement_id"] for item in first_page["items"] + second_page["items"]], movement_ids[4:2:-1] + movement_ids[2:0:-1])

        date_only = client.get("/api/stock/movements", params={
            "start_date": "2099-04-05", "end_date": "2099-04-05", "page_size": 20,
        }).json()["items"]
        self.assertEqual({item["movement_id"] for item in date_only}, set(movement_ids[1:4]))
        type_only = client.get("/api/stock/movements", params={"movement_type": "ADJUST_OUT", "page_size": 100}).json()["items"]
        self.assertIn(movement_ids[2], {item["movement_id"] for item in type_only})
        reference_only = client.get("/api/stock/movements", params={"reference_code": "FR11-BOUNDARY-START"}).json()["items"]
        self.assertEqual([item["movement_id"] for item in reference_only], [movement_ids[1]])

        combined = client.get("/api/stock/movements", params={
            "product_id": self.product_id,
            "start_date": "2099-04-05",
            "end_date": "2099-04-05",
            "movement_type": "ADJUST_OUT",
            "reference_code": "FR11-SAME-TIME-SECOND",
        }).json()
        self.assertEqual(combined["pagination"]["total_items"], 1)
        self.assertEqual(combined["items"][0]["movement_id"], movement_ids[2])
        self.assertEqual(client.get("/api/stock/movements", params={"product_id": 2_147_483_647}).json()["items"], [])
        self.assertEqual(client.get("/api/stock/movements", params={"reference_code": "' OR 1=1 --"}).json()["items"], [])

        for params in (
            {"page": 0}, {"page_size": 101}, {"product_id": 0},
            {"start_date": "2099-04-06", "end_date": "2099-04-05"},
            {"movement_type": "SALE"}, {"start_date": "not-a-date"},
            {"reference_code": "   "},
        ):
            self.assertEqual(client.get("/api/stock/movements", params=params).status_code, 422, params)


if __name__ == "__main__":
    unittest.main()
