from typing import Any

from psycopg import Connection
from psycopg.rows import dict_row


class CustomerRepository:
    _COLUMNS = "customer_id, full_name, email, phone, city, created_at"

    def create_customer(
        self, connection: Connection[Any], *, full_name: str, email: str, phone: str, city: str
    ) -> dict[str, Any]:
        with connection.cursor(row_factory=dict_row) as cursor:
            cursor.execute(
                "INSERT INTO customers (full_name, email, phone, city, created_at) "
                "VALUES (%s, %s, %s, %s, NOW()) RETURNING " + self._COLUMNS,
                (full_name, email, phone, city),
            )
            return cursor.fetchone()

    def customer_exists(self, connection: Connection[Any], customer_id: int) -> bool:
        with connection.cursor() as cursor:
            cursor.execute("SELECT 1 FROM customers WHERE customer_id = %s", (customer_id,))
            return cursor.fetchone() is not None

    def get_customer(self, connection: Connection[Any], customer_id: int) -> dict[str, Any] | None:
        with connection.cursor(row_factory=dict_row) as cursor:
            cursor.execute(
                "SELECT " + self._COLUMNS + " FROM customers WHERE customer_id = %s",
                (customer_id,),
            )
            return cursor.fetchone()

    def update_customer(
        self, connection: Connection[Any], *, customer_id: int, changes: dict[str, Any]
    ) -> dict[str, Any] | None:
        assignments = ", ".join(f"{column} = %s" for column in changes)
        with connection.cursor(row_factory=dict_row) as cursor:
            cursor.execute(
                f"UPDATE customers SET {assignments} WHERE customer_id = %s RETURNING {self._COLUMNS}",
                (*changes.values(), customer_id),
            )
            return cursor.fetchone()

    def list_customer_orders(
        self, connection: Connection[Any], customer_id: int
    ) -> list[dict[str, Any]]:
        with connection.cursor(row_factory=dict_row) as cursor:
            cursor.execute(
                "SELECT order_id, ordered_at, status, total_vnd FROM orders "
                "WHERE customer_id = %s ORDER BY ordered_at DESC, order_id DESC",
                (customer_id,),
            )
            return list(cursor.fetchall())
