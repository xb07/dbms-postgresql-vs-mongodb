from typing import Any

from psycopg import Connection
from psycopg.rows import dict_row


class OrderRepository:
    """Transactional persistence operations for creating completed sales orders."""

    def customer_exists(self, connection: Connection[Any], customer_id: int) -> bool:
        with connection.cursor() as cursor:
            cursor.execute("SELECT 1 FROM customers WHERE customer_id = %s", (customer_id,))
            return cursor.fetchone() is not None

    def lock_products(
        self, connection: Connection[Any], product_ids: list[int]
    ) -> list[dict[str, Any]]:
        """Return authoritative prices/stocks while locking rows in a stable order."""
        with connection.cursor(row_factory=dict_row) as cursor:
            cursor.execute(
                """
                SELECT product_id, price_vnd, stock_qty
                FROM products
                WHERE product_id = ANY(%s)
                ORDER BY product_id ASC
                FOR UPDATE
                """,
                (product_ids,),
            )
            return list(cursor.fetchall())

    def create_order(
        self, connection: Connection[Any], *, customer_id: int, total_vnd: int
    ) -> dict[str, Any]:
        with connection.cursor(row_factory=dict_row) as cursor:
            cursor.execute(
                """
                INSERT INTO orders (customer_id, ordered_at, status, total_vnd)
                VALUES (%s, NOW(), 'COMPLETED', %s)
                RETURNING order_id, customer_id, ordered_at, status, total_vnd
                """,
                (customer_id, total_vnd),
            )
            return cursor.fetchone()

    def create_order_items(
        self, connection: Connection[Any], *, order_id: int, items: list[dict[str, int]]
    ) -> None:
        with connection.cursor() as cursor:
            cursor.executemany(
                """
                INSERT INTO order_items (order_id, product_id, quantity, unit_price_vnd, line_total_vnd)
                VALUES (%s, %s, %s, %s, %s)
                """,
                [
                    (
                        order_id,
                        item["product_id"],
                        item["quantity"],
                        item["unit_price_vnd"],
                        item["line_total_vnd"],
                    )
                    for item in items
                ],
            )

    def deduct_stock(self, connection: Connection[Any], items: list[dict[str, int]]) -> None:
        with connection.cursor() as cursor:
            cursor.executemany(
                "UPDATE products SET stock_qty = stock_qty - %s WHERE product_id = %s",
                [(item["quantity"], item["product_id"]) for item in items],
            )

    @staticmethod
    def _order_filters(
        *, status_filter: str | None, customer_id: int | None,
        start_date: Any | None, end_date: Any | None,
    ) -> tuple[str, list[Any]]:
        clauses: list[str] = []
        params: list[Any] = []
        if status_filter is not None:
            clauses.append("o.status = %s")
            params.append(status_filter)
        if customer_id is not None:
            clauses.append("o.customer_id = %s")
            params.append(customer_id)
        if start_date is not None:
            clauses.append("o.ordered_at >= (%s::date::timestamp AT TIME ZONE 'Asia/Ho_Chi_Minh')")
            params.append(start_date)
        if end_date is not None:
            clauses.append(
                "o.ordered_at < ((%s::date + 1)::timestamp AT TIME ZONE 'Asia/Ho_Chi_Minh')"
            )
            params.append(end_date)
        return (" WHERE " + " AND ".join(clauses) if clauses else "", params)

    def list_orders(
        self, connection: Connection[Any], *, page: int, page_size: int,
        status_filter: str | None, customer_id: int | None,
        start_date: Any | None, end_date: Any | None,
    ) -> tuple[list[dict[str, Any]], int]:
        where_sql, params = self._order_filters(
            status_filter=status_filter, customer_id=customer_id,
            start_date=start_date, end_date=end_date,
        )
        with connection.cursor(row_factory=dict_row) as cursor:
            cursor.execute(
                "SELECT COUNT(*) AS total_items FROM orders o" + where_sql,
                params,
            )
            total_items = cursor.fetchone()["total_items"]
            cursor.execute(
                """
                SELECT o.order_id, o.ordered_at, o.status, o.total_vnd,
                       c.customer_id, c.full_name, c.email, c.phone, c.city
                FROM orders o JOIN customers c ON c.customer_id = o.customer_id
                """ + where_sql + " ORDER BY o.ordered_at DESC, o.order_id DESC LIMIT %s OFFSET %s",
                (*params, page_size, (page - 1) * page_size),
            )
            return list(cursor.fetchall()), total_items

    def get_order_detail(self, connection: Connection[Any], order_id: int) -> list[dict[str, Any]]:
        with connection.cursor(row_factory=dict_row) as cursor:
            cursor.execute(
                """
                SELECT o.order_id, o.ordered_at, o.status, o.total_vnd,
                       c.customer_id, c.full_name, c.email, c.phone, c.city,
                       oi.quantity, oi.unit_price_vnd, oi.line_total_vnd,
                       p.product_id, p.sku, p.name AS product_name
                FROM orders o
                JOIN customers c ON c.customer_id = o.customer_id
                JOIN order_items oi ON oi.order_id = o.order_id
                JOIN products p ON p.product_id = oi.product_id
                WHERE o.order_id = %s
                ORDER BY oi.order_item_id ASC
                """,
                (order_id,),
            )
            return list(cursor.fetchall())

    def get_order_header(self, connection: Connection[Any], order_id: int) -> dict[str, Any] | None:
        with connection.cursor(row_factory=dict_row) as cursor:
            cursor.execute(
                """
                SELECT o.order_id, o.ordered_at, o.status, o.total_vnd,
                       c.customer_id, c.full_name, c.email, c.phone, c.city
                FROM orders o JOIN customers c ON c.customer_id = o.customer_id
                WHERE o.order_id = %s
                """,
                (order_id,),
            )
            return cursor.fetchone()
