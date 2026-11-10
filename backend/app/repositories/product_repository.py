from typing import Any

from psycopg import Connection
from psycopg.rows import dict_row


class ProductRepository:
    """Product queries using parameterized psycopg statements."""

    _SELECT_COLUMNS = """
        p.product_id,
        p.sku,
        p.name,
        p.price_vnd,
        p.stock_qty,
        c.category_id,
        c.name AS category_name
    """

    @staticmethod
    def _where_clause(
        keyword: str | None,
        category_id: int | None,
        min_price: int | None,
        max_price: int | None,
        in_stock: bool,
    ) -> tuple[str, tuple[Any, ...]]:
        conditions: list[str] = []
        params: list[Any] = []
        if keyword:
            pattern = f"%{keyword}%"
            conditions.append("(p.sku ILIKE %s OR p.name ILIKE %s)")
            params.extend((pattern, pattern))
        if category_id is not None:
            conditions.append("p.category_id = %s")
            params.append(category_id)
        if min_price is not None:
            conditions.append("p.price_vnd >= %s")
            params.append(min_price)
        if max_price is not None:
            conditions.append("p.price_vnd <= %s")
            params.append(max_price)
        if in_stock:
            conditions.append("p.stock_qty > 0")
        return (" WHERE " + " AND ".join(conditions) if conditions else "", tuple(params))

    def list_products(
        self,
        connection: Connection[Any],
        *,
        page: int,
        page_size: int,
        keyword: str | None,
        category_id: int | None = None,
        min_price: int | None = None,
        max_price: int | None = None,
        in_stock: bool = False,
    ) -> tuple[list[dict[str, Any]], int]:
        where_sql, filter_params = self._where_clause(
            keyword, category_id, min_price, max_price, in_stock
        )
        offset = (page - 1) * page_size

        with connection.cursor(row_factory=dict_row) as cursor:
            cursor.execute(
                "SELECT COUNT(*) AS total_items FROM products p" + where_sql,
                filter_params,
            )
            total_items = cursor.fetchone()["total_items"]
            cursor.execute(
                "SELECT "
                + self._SELECT_COLUMNS
                + " FROM products p JOIN categories c ON c.category_id = p.category_id"
                + where_sql
                + " ORDER BY p.product_id ASC LIMIT %s OFFSET %s",
                (*filter_params, page_size, offset),
            )
            return list(cursor.fetchall()), total_items

    def get_product(self, connection: Connection[Any], product_id: int) -> dict[str, Any] | None:
        with connection.cursor(row_factory=dict_row) as cursor:
            cursor.execute(
                "SELECT "
                + self._SELECT_COLUMNS
                + " FROM products p JOIN categories c ON c.category_id = p.category_id"
                + " WHERE p.product_id = %s",
                (product_id,),
            )
            return cursor.fetchone()

    def create_product(
        self,
        connection: Connection[Any],
        *,
        sku: str,
        name: str,
        price_vnd: int,
        category_id: int,
        stock_qty: int,
    ) -> dict[str, Any] | None:
        """Insert a product only when its category exists, returning joined category data."""
        with connection.cursor(row_factory=dict_row) as cursor:
            cursor.execute(
                """
                WITH inserted AS (
                    INSERT INTO products (category_id, sku, name, price_vnd, stock_qty, created_at)
                    SELECT c.category_id, %s, %s, %s, %s, NOW()
                    FROM categories c
                    WHERE c.category_id = %s
                    RETURNING product_id, category_id, sku, name, price_vnd, stock_qty
                )
                SELECT i.product_id, i.sku, i.name, i.price_vnd, i.stock_qty,
                       i.category_id, c.name AS category_name
                FROM inserted i
                JOIN categories c ON c.category_id = i.category_id
                """,
                (sku, name, price_vnd, stock_qty, category_id),
            )
            return cursor.fetchone()

    def update_product(
        self, connection: Connection[Any], *, product_id: int, changes: dict[str, Any]
    ) -> dict[str, Any] | None:
        """Update whitelisted columns after the service has validated the product/category."""
        assignments = ", ".join(f"{column} = %s" for column in changes)
        with connection.cursor(row_factory=dict_row) as cursor:
            cursor.execute(
                f"UPDATE products SET {assignments} WHERE product_id = %s RETURNING product_id",
                (*changes.values(), product_id),
            )
            if cursor.fetchone() is None:
                return None
        return self.get_product(connection, product_id)

    def product_exists_for_update(self, connection: Connection[Any], product_id: int) -> bool:
        with connection.cursor() as cursor:
            cursor.execute("SELECT 1 FROM products WHERE product_id = %s FOR UPDATE", (product_id,))
            return cursor.fetchone() is not None

    def category_exists(self, connection: Connection[Any], category_id: int) -> bool:
        with connection.cursor() as cursor:
            cursor.execute("SELECT 1 FROM categories WHERE category_id = %s", (category_id,))
            return cursor.fetchone() is not None

    def delete_product(self, connection: Connection[Any], product_id: int) -> str | None:
        """Lock, verify historical references, then delete in one transaction."""
        if not self.product_exists_for_update(connection, product_id):
            return "not_found"
        with connection.cursor() as cursor:
            cursor.execute("SELECT 1 FROM order_items WHERE product_id = %s LIMIT 1", (product_id,))
            if cursor.fetchone() is not None:
                return "order_items"
            cursor.execute("SELECT 1 FROM stock_movements WHERE product_id = %s LIMIT 1", (product_id,))
            if cursor.fetchone() is not None:
                return "stock_movements"
            cursor.execute("DELETE FROM products WHERE product_id = %s", (product_id,))
        return None
