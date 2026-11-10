from datetime import date

from app.core.database import get_db_connection
from app.repositories.report_repository import ReportRepository
from app.schemas.product import PaginationMetadata
from app.schemas.report import (
    RevenueDayResponse,
    RevenueReportResponse,
    TopCustomerResponse,
    TopCustomersReportResponse,
)


class ReportService:
    def __init__(self, repository: ReportRepository | None = None) -> None:
        self._repository = repository or ReportRepository()

    def revenue_by_day(self, *, start_date: date, end_date: date) -> RevenueReportResponse:
        with get_db_connection() as connection:
            rows = self._repository.revenue_by_day(
                connection, start_date=start_date, end_date=end_date
            )
        return RevenueReportResponse(items=[RevenueDayResponse(**row) for row in rows])

    def top_customers(
        self, *, min_total_vnd: int, page: int, page_size: int
    ) -> TopCustomersReportResponse:
        with get_db_connection() as connection:
            rows, total_items = self._repository.top_customers(
                connection,
                min_total_vnd=min_total_vnd,
                page=page,
                page_size=page_size,
            )
        return TopCustomersReportResponse(
            items=[TopCustomerResponse(**row) for row in rows],
            pagination=PaginationMetadata.from_total(
                page=page, page_size=page_size, total_items=total_items
            ),
        )
