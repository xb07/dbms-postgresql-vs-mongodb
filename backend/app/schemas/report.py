from datetime import date

from pydantic import BaseModel

from app.schemas.product import PaginationMetadata
from app.schemas.money import MoneyValue


class RevenueDayResponse(BaseModel):
    report_date: date
    revenue_vnd: MoneyValue
    completed_order_count: int


class RevenueReportResponse(BaseModel):
    items: list[RevenueDayResponse]


class TopCustomerResponse(BaseModel):
    customer_id: int
    full_name: str
    email: str
    phone: str
    city: str
    total_completed_vnd: MoneyValue
    completed_order_count: int


class TopCustomersReportResponse(BaseModel):
    items: list[TopCustomerResponse]
    pagination: PaginationMetadata
