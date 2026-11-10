from datetime import date
from typing import Annotated, Literal

from fastapi import APIRouter, Depends, HTTPException, Path, Query

from app.schemas.order import OrderCreateRequest, OrderResponse, OrderListResponse, OrderDetailResponse
from app.services.order_service import OrderService

router = APIRouter(prefix="/orders", tags=["Orders"])


def get_order_service() -> OrderService:
    return OrderService()


@router.post("", response_model=OrderResponse, status_code=201)
def create_order(
    order: OrderCreateRequest,
    service: OrderService = Depends(get_order_service),
) -> OrderResponse:
    return service.create_order(order)


@router.get("", response_model=OrderListResponse)
def list_orders(
    page: Annotated[int, Query(ge=1)] = 1,
    page_size: Annotated[int, Query(ge=1, le=100)] = 20,
    status_filter: Annotated[Literal["COMPLETED", "PENDING", "CANCELLED"] | None, Query(alias="status")] = None,
    customer_id: Annotated[int | None, Query(ge=1)] = None,
    start_date: date | None = None,
    end_date: date | None = None,
    service: OrderService = Depends(get_order_service),
) -> OrderListResponse:
    if start_date is not None and end_date is not None and start_date > end_date:
        raise HTTPException(status_code=422, detail="start_date must be less than or equal to end_date")
    return service.list_orders(page=page, page_size=page_size, status_filter=status_filter,
                               customer_id=customer_id, start_date=start_date, end_date=end_date)


@router.get("/{order_id}", response_model=OrderDetailResponse)
def get_order(
    order_id: Annotated[int, Path(ge=1)],
    service: OrderService = Depends(get_order_service),
) -> OrderDetailResponse:
    return service.get_order(order_id)
