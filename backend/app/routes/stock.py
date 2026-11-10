from datetime import date
from typing import Annotated, Literal

from fastapi import APIRouter, Depends
from fastapi import HTTPException, Query

from app.schemas.stock import (
    StockAdjustmentRequest,
    StockAdjustmentResponse,
    StockReceiptRequest,
    StockReceiptResponse,
    StockMovementListResponse,
)
from app.services.stock_service import StockService

router = APIRouter(prefix="/stock", tags=["Stock"])


def get_stock_service() -> StockService:
    return StockService()


@router.post("/receipts", response_model=StockReceiptResponse, status_code=201)
def receive_stock(
    receipt: StockReceiptRequest,
    service: StockService = Depends(get_stock_service),
) -> StockReceiptResponse:
    return service.receive_stock(receipt)


@router.post("/adjustments", response_model=StockAdjustmentResponse, status_code=201)
def adjust_stock(
    adjustment: StockAdjustmentRequest,
    service: StockService = Depends(get_stock_service),
) -> StockAdjustmentResponse:
    return service.adjust_stock(adjustment)


@router.get("/movements", response_model=StockMovementListResponse)
def list_stock_movements(
    page: Annotated[int, Query(ge=1)] = 1,
    page_size: Annotated[int, Query(ge=1, le=100)] = 20,
    product_id: Annotated[int | None, Query(ge=1, le=2_147_483_647)] = None,
    start_date: date | None = None,
    end_date: date | None = None,
    movement_type: Literal["RECEIPT", "ADJUST_IN", "ADJUST_OUT"] | None = None,
    reference_code: Annotated[str | None, Query(min_length=1)] = None,
    service: StockService = Depends(get_stock_service),
) -> StockMovementListResponse:
    if start_date is not None and end_date is not None and start_date > end_date:
        raise HTTPException(status_code=422, detail="start_date must be less than or equal to end_date")
    normalized_reference = reference_code.strip() if reference_code is not None else None
    if reference_code is not None and not normalized_reference:
        raise HTTPException(status_code=422, detail="reference_code must not be blank")
    return service.list_movements(
        page=page,
        page_size=page_size,
        product_id=product_id,
        start_date=start_date,
        end_date=end_date,
        movement_type=movement_type,
        reference_code=normalized_reference,
    )
