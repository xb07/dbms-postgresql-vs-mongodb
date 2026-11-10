from datetime import date
from typing import Any

from psycopg import Connection
from psycopg.rows import dict_row


class ReportRepository:
    _HIGH_VALUE_CUSTOMER_SUBQUERY = """
        SELECT o.customer_id
        FROM orders o
        WHERE o.status = 'COMPLETED'
        GROUP BY o.customer_id
        HAVING SUM(o.total_vnd) > %s
    """

    def revenue_by_day(
        self, connection: Connection[Any], *, start_date: date, end_date: date
    ) -> list[dict[str, Any]]:
        with connection.cursor(row_factory=dict_row) as cursor:
            cursor.execute(
                """
                WITH bounds AS (
                    SELECT %s::date AS start_date, %s::date AS end_date
                ), calendar AS (
                    SELECT generate_series(
                        start_date::timestamp,
                        end_date::timestamp,
                        INTERVAL '1 day'
                    )::date AS report_date
                    FROM bounds
                ), daily_revenue AS (
                    SELECT (o.ordered_at AT TIME ZONE 'Asia/Ho_Chi_Minh')::date AS report_date,
                           SUM(o.total_vnd) AS revenue_vnd,
                           COUNT(*)::bigint AS completed_order_count
                    FROM orders o
                    CROSS JOIN bounds b
                    WHERE o.status = 'COMPLETED'
                      AND o.ordered_at >= (b.start_date::timestamp AT TIME ZONE 'Asia/Ho_Chi_Minh')
                      AND o.ordered_at < ((b.end_date + 1)::timestamp AT TIME ZONE 'Asia/Ho_Chi_Minh')
                    GROUP BY (o.ordered_at AT TIME ZONE 'Asia/Ho_Chi_Minh')::date
                )
                SELECT calendar.report_date,
                       COALESCE(daily_revenue.revenue_vnd, 0) AS revenue_vnd,
                       COALESCE(daily_revenue.completed_order_count, 0)::bigint AS completed_order_count
                FROM calendar
                LEFT JOIN daily_revenue USING (report_date)
                ORDER BY calendar.report_date ASC
                """,
                (start_date, end_date),
            )
            return list(cursor.fetchall())

    def top_customers(
        self,
        connection: Connection[Any],
        *,
        min_total_vnd: int,
        page: int,
        page_size: int,
    ) -> tuple[list[dict[str, Any]], int]:
        with connection.cursor(row_factory=dict_row) as cursor:
            cursor.execute(
                "SELECT COUNT(*) AS total_items FROM customers c "
                "WHERE c.customer_id IN (" + self._HIGH_VALUE_CUSTOMER_SUBQUERY + ")",
                (min_total_vnd,),
            )
            total_items = cursor.fetchone()["total_items"]
            cursor.execute(
                """
                WITH customer_totals AS (
                    SELECT o.customer_id,
                           SUM(o.total_vnd) AS total_completed_vnd,
                           COUNT(*) AS completed_order_count
                    FROM orders o
                    WHERE o.status = 'COMPLETED'
                    GROUP BY o.customer_id
                )
                SELECT c.customer_id, c.full_name, c.email, c.phone, c.city,
                       customer_totals.total_completed_vnd,
                       customer_totals.completed_order_count
                FROM customers c
                JOIN customer_totals ON customer_totals.customer_id = c.customer_id
                WHERE c.customer_id IN (
                """ + self._HIGH_VALUE_CUSTOMER_SUBQUERY + """
                )
                ORDER BY customer_totals.total_completed_vnd DESC, c.customer_id ASC
                LIMIT %s OFFSET %s
                """,
                (min_total_vnd, page_size, (page - 1) * page_size),
            )
            return list(cursor.fetchall()), total_items
