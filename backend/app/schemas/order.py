from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field

from app.schemas.money import MoneyValue


class OrderItemCreateRequest(BaseModel):
    """A requested product and quantity; all monetary values are server-owned."""

    model_config = ConfigDict(extra="forbid")

    product_id: int = Field(ge=1)
    quantity: int = Field(gt=0)


class OrderCreateRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    customer_id: int = Field(ge=1)
    items: list[OrderItemCreateRequest] = Field(min_length=1)


class OrderItemResponse(BaseModel):
    product_id: int
    quantity: int
    unit_price_vnd: MoneyValue
    line_total_vnd: MoneyValue


class OrderResponse(BaseModel):
    order_id: int
    customer_id: int
    ordered_at: datetime
    status: str
    total_vnd: MoneyValue
    items: list[OrderItemResponse]


class OrderCustomerResponse(BaseModel):
    customer_id: int
    full_name: str
    email: str
    phone: str
    city: str


class OrderProductResponse(BaseModel):
    product_id: int
    sku: str
    name: str


class OrderListItemResponse(BaseModel):
    order_id: int
    ordered_at: datetime
    status: str
    total_vnd: MoneyValue
    customer: OrderCustomerResponse


class PaginationMetadata(BaseModel):
    page: int
    page_size: int
    total_items: int
    total_pages: int


class OrderListResponse(BaseModel):
    items: list[OrderListItemResponse]
    pagination: PaginationMetadata


class OrderDetailItemResponse(BaseModel):
    product: OrderProductResponse
    quantity: int
    unit_price_vnd: MoneyValue
    line_total_vnd: MoneyValue


class OrderDetailResponse(BaseModel):
    order_id: int
    ordered_at: datetime
    status: str
    total_vnd: MoneyValue
    customer: OrderCustomerResponse
    items: list[OrderDetailItemResponse]
