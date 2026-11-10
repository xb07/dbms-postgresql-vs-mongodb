from typing import Any

from psycopg import Connection
from psycopg.rows import dict_row


class StockRepository:
    """Persistence operations for stock transactions."""

    def lock_product(self, connection: Connection[Any], product_id: int) -> dict[str, Any] | None:
        with connection.cursor(row_factory=dict_row) as cursor:
            cursor.execute(
                "SELECT product_id, sku, name, stock_qty FROM products "
                "WHERE product_id = %s FOR UPDATE",
                (product_id,),
            )
            return cursor.fetchone()

    @staticmethod
    def _movement_filters(
        *,
        product_id: int | None,
        start_date: Any | None,
        end_date: Any | None,
        movement_type: str | None,
        reference_code: str | None,
    ) -> tuple[str, tuple[Any, ...]]:
        conditions: list[str] = []
        params: list[Any] = []
        if product_id is not None:
            conditions.append("sm.product_id = %s")
            params.append(product_id)
        if start_date is not None:
            conditions.append("sm.occurred_at >= (%s::date::timestamp AT TIME ZONE 'Asia/Ho_Chi_Minh')")
            params.append(start_date)
        if end_date is not None:
            conditions.append(
                "sm.occurred_at < ((%s::date + 1)::timestamp AT TIME ZONE 'Asia/Ho_Chi_Minh')"
            )
            params.append(end_date)
        if movement_type is not None:
            conditions.append("sm.movement_type = %s")
            params.append(movement_type)
        if reference_code is not None:
            conditions.append("sm.reference_code = %s")
            params.append(reference_code)
        where_sql = " WHERE " + " AND ".join(conditions) if conditions else ""
        return where_sql, tuple(params)

    def list_movements(
        self,
        connection: Connection[Any],
        *,
        page: int,
        page_size: int,
        product_id: int | None,
        start_date: Any | None,
        end_date: Any | None,
        movement_type: str | None,
        reference_code: str | None,
    ) -> tuple[list[dict[str, Any]], int]:
        where_sql, filter_params = self._movement_filters(
            product_id=product_id,
            start_date=start_date,
            end_date=end_date,
            movement_type=movement_type,
            reference_code=reference_code,
        )
        with connection.cursor(row_factory=dict_row) as cursor:
            cursor.execute(
                "SELECT COUNT(*) AS total_items FROM stock_movements sm" + where_sql,
                filter_params,
            )
            total_items = cursor.fetchone()["total_items"]
            cursor.execute(
                """
                SELECT sm.movement_id, sm.product_id, p.sku, p.name,
                       sm.movement_type, sm.quantity, sm.stock_before,
                       sm.stock_after, sm.occurred_at, sm.reference_code
                FROM stock_movements sm
                JOIN products p ON p.product_id = sm.product_id
                """ + where_sql +
                " ORDER BY sm.occurred_at DESC, sm.movement_id DESC LIMIT %s OFFSET %s",
                (*filter_params, page_size, (page - 1) * page_size),
            )
            return list(cursor.fetchall()), total_items

    def update_stock(self, connection: Connection[Any], *, product_id: int, stock_after: int) -> None:
        with connection.cursor() as cursor:
            cursor.execute(
                "UPDATE products SET stock_qty = %s WHERE product_id = %s",
                (stock_after, product_id),
            )
            if cursor.rowcount != 1:
                raise RuntimeError("Locked product disappeared during stock receipt")

    def create_receipt(
        self,
        connection: Connection[Any],
        *,
        product_id: int,
        quantity: int,
        stock_before: int,
        stock_after: int,
        reference_code: str,
    ) -> dict[str, Any]:
        return self.create_movement(
            connection,
            product_id=product_id,
            movement_type="RECEIPT",
            quantity=quantity,
            stock_before=stock_before,
            stock_after=stock_after,
            reference_code=reference_code,
        )

    def create_adjustment(
        self,
        connection: Connection[Any],
        *,
        product_id: int,
        movement_type: str,
        quantity: int,
        stock_before: int,
        stock_after: int,
        reference_code: str,
    ) -> dict[str, Any]:
        return self.create_movement(
            connection,
            product_id=product_id,
            movement_type=movement_type,
            quantity=quantity,
            stock_before=stock_before,
            stock_after=stock_after,
            reference_code=reference_code,
        )

    @staticmethod
    def create_movement(
        connection: Connection[Any],
        *,
        product_id: int,
        movement_type: str,
        quantity: int,
        stock_before: int,
        stock_after: int,
        reference_code: str,
    ) -> dict[str, Any]:
        with connection.cursor(row_factory=dict_row) as cursor:
            cursor.execute(
                """
                INSERT INTO stock_movements
                    (product_id, occurred_at, movement_type, quantity,
                     stock_before, stock_after, reference_code)
                VALUES (%s, NOW(), %s, %s, %s, %s, %s)
                RETURNING movement_id, product_id, quantity, stock_before,
                          stock_after, occurred_at, reference_code
                """,
                (product_id, movement_type, quantity, stock_before, stock_after, reference_code),
            )
            return cursor.fetchone()
