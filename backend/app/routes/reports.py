from datetime import date
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Query

from app.schemas.report import RevenueReportResponse, TopCustomersReportResponse
from app.services.report_service import ReportService

router = APIRouter(prefix="/reports", tags=["Reports"])


def get_report_service() -> ReportService:
    return ReportService()


@router.get("/revenue", response_model=RevenueReportResponse)
def revenue_by_day(
    start_date: date,
    end_date: date,
    service: ReportService = Depends(get_report_service),
) -> RevenueReportResponse:
    if start_date > end_date:
        raise HTTPException(status_code=422, detail="start_date must be less than or equal to end_date")
    return service.revenue_by_day(start_date=start_date, end_date=end_date)


@router.get("/top-customers", response_model=TopCustomersReportResponse)
def top_customers(
    min_total_vnd: Annotated[int, Query(ge=0, le=9_223_372_036_854_775_807)],
    page: Annotated[int, Query(ge=1)] = 1,
    page_size: Annotated[int, Query(ge=1, le=100)] = 20,
    service: ReportService = Depends(get_report_service),
) -> TopCustomersReportResponse:
    return service.top_customers(
        min_total_vnd=min_total_vnd,
        page=page,
        page_size=page_size,
    )
