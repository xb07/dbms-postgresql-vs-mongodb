import unittest
from uuid import uuid4

from fastapi.testclient import TestClient

from app.core.database import close_db_pool, get_db_connection, init_db_pool
from app.main import app


class ReportIntegrationTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        init_db_pool()
        cls.token = uuid4().hex
        cls.order_ids: list[int] = []
        cls.customer_ids: dict[str, int] = {}
        with get_db_connection() as connection:
            with connection.cursor() as cursor:
                cursor.execute("SELECT COALESCE(SUM(total_vnd), 0) FROM orders WHERE status = 'COMPLETED'")
                cls.threshold = int(cursor.fetchone()[0]) + 1_000

                for key in ("boundary", "high_a", "high_b", "exact", "pending_only"):
                    cursor.execute(
                        "INSERT INTO customers (full_name, email, phone, city, created_at) "
                        "VALUES (%s, %s, %s, %s, NOW()) RETURNING customer_id",
                        (f"FR12 {key}", f"fr12-{key}-{cls.token}@example.test", "0", "Report Test"),
                    )
                    cls.customer_ids[key] = cursor.fetchone()[0]

                high_total = cls.threshold + 100
                specifications = [
                    ("boundary", "2099-04-04T16:59:59.999999+00:00", "COMPLETED", 500_000),
                    ("boundary", "2099-04-04T17:00:00+00:00", "COMPLETED", 1_250_000),
                    ("boundary", "2099-04-05T16:59:59.999999+00:00", "COMPLETED", 2_750_000),
                    ("boundary", "2099-04-05T12:00:00+00:00", "PENDING", 9_000_000),
                    ("boundary", "2099-04-05T13:00:00+00:00", "CANCELLED", 8_000_000),
                    ("boundary", "2099-04-06T17:00:00+00:00", "COMPLETED", 500_000),
                    ("boundary", "2099-04-07T17:00:00+00:00", "COMPLETED", 600_000),
                    ("high_a", "2099-05-01T10:00:00+00:00", "COMPLETED", 400_000_000_000),
                    ("high_a", "2099-05-02T10:00:00+00:00", "COMPLETED", high_total - 400_000_000_000),
                    ("high_b", "2099-05-03T10:00:00+00:00", "COMPLETED", high_total),
                    ("exact", "2099-05-04T10:00:00+00:00", "COMPLETED", cls.threshold),
                    ("exact", "2099-05-05T10:00:00+00:00", "PENDING", high_total),
                    ("pending_only", "2099-05-06T10:00:00+00:00", "PENDING", high_total),
                ]
                for customer_key, ordered_at, status, total_vnd in specifications:
                    cursor.execute(
                        "INSERT INTO orders (customer_id, ordered_at, status, total_vnd) "
                        "VALUES (%s, %s, %s, %s) RETURNING order_id",
                        (cls.customer_ids[customer_key], ordered_at, status, total_vnd),
                    )
                    cls.order_ids.append(cursor.fetchone()[0])

        cls.client = TestClient(app)

    @classmethod
    def tearDownClass(cls):
        with get_db_connection() as connection:
            with connection.cursor() as cursor:
                cursor.execute("DELETE FROM orders WHERE order_id = ANY(%s)", (cls.order_ids,))
                cursor.execute("DELETE FROM customers WHERE customer_id = ANY(%s)", (list(cls.customer_ids.values()),))
        close_db_pool()

    def test_revenue_daily_totals_statuses_zero_days_and_vietnam_date_boundaries(self):
        response = self.client.get(
            "/api/reports/revenue",
            params={"start_date": "2099-04-05", "end_date": "2099-04-07"},
        )
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()["items"], [
            {"report_date": "2099-04-05", "revenue_vnd": 4_000_000, "completed_order_count": 2},
            {"report_date": "2099-04-06", "revenue_vnd": 0, "completed_order_count": 0},
            {"report_date": "2099-04-07", "revenue_vnd": 500_000, "completed_order_count": 1},
        ])

        self.assertEqual(self.client.get("/api/reports/revenue").status_code, 422)
        self.assertEqual(self.client.get(
            "/api/reports/revenue", params={"start_date": "2099-04-08", "end_date": "2099-04-07"},
        ).status_code, 422)
        self.assertEqual(self.client.get(
            "/api/reports/revenue", params={"start_date": "not-a-date", "end_date": "2099-04-07"},
        ).status_code, 422)

    def test_top_customers_strict_threshold_order_counts_and_stable_pagination(self):
        first = self.client.get("/api/reports/top-customers", params={
            "min_total_vnd": self.threshold, "page": 1, "page_size": 1,
        })
        second = self.client.get("/api/reports/top-customers", params={
            "min_total_vnd": self.threshold, "page": 2, "page_size": 1,
        })
        self.assertEqual(first.status_code, 200)
        self.assertEqual(first.json()["pagination"]["total_items"], 2)
        self.assertEqual(first.json()["pagination"]["total_pages"], 2)
        self.assertEqual(first.json()["items"][0]["customer_id"], self.customer_ids["high_a"])
        self.assertEqual(second.json()["items"][0]["customer_id"], self.customer_ids["high_b"])
        self.assertEqual(first.json()["items"][0]["total_completed_vnd"], self.threshold + 100)
        self.assertEqual(first.json()["items"][0]["completed_order_count"], 2)
        returned_ids = {
            first.json()["items"][0]["customer_id"],
            second.json()["items"][0]["customer_id"],
        }
        self.assertNotIn(self.customer_ids["exact"], returned_ids)
        self.assertNotIn(self.customer_ids["pending_only"], returned_ids)

        empty = self.client.get("/api/reports/top-customers", params={
            "min_total_vnd": self.threshold + 100,
        })
        self.assertEqual(empty.status_code, 200)
        self.assertEqual(empty.json()["items"], [])
        self.assertEqual(empty.json()["pagination"]["total_items"], 0)

        for params in (
            {"min_total_vnd": -1}, {"min_total_vnd": "not-an-integer"},
            {"min_total_vnd": 0, "page": 0}, {"min_total_vnd": 0, "page_size": 101},
            {"min_total_vnd": 0, "page_size": "1 OR 1=1"},
        ):
            self.assertEqual(self.client.get("/api/reports/top-customers", params=params).status_code, 422)


if __name__ == "__main__":
    unittest.main()
