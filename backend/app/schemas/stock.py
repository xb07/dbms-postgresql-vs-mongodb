from datetime import datetime

from typing import Literal

from pydantic import BaseModel, ConfigDict, Field

from app.schemas.product import PaginationMetadata


class StockReceiptRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    product_id: int = Field(strict=True, ge=1, le=2_147_483_647)
    quantity: int = Field(strict=True, gt=0, le=2_147_483_647)


class StockReceiptResponse(BaseModel):
    movement_id: int
    product_id: int
    sku: str
    name: str
    quantity: int
    stock_before: int
    stock_after: int
    occurred_at: datetime
    reference_code: str


class StockAdjustmentRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    product_id: int = Field(strict=True, ge=1, le=2_147_483_647)
    adjustment_type: Literal["ADJUST_IN", "ADJUST_OUT"]
    quantity: int = Field(strict=True, gt=0, le=2_147_483_647)


class StockAdjustmentResponse(BaseModel):
    movement_id: int
    product_id: int
    sku: str
    name: str
    adjustment_type: Literal["ADJUST_IN", "ADJUST_OUT"]
    quantity: int
    stock_before: int
    stock_after: int
    occurred_at: datetime
    reference_code: str


class StockMovementItemResponse(BaseModel):
    movement_id: int
    product_id: int
    sku: str
    name: str
    movement_type: Literal["RECEIPT", "ADJUST_IN", "ADJUST_OUT"]
    quantity: int
    stock_before: int
    stock_after: int
    occurred_at: datetime
    reference_code: str


class StockMovementListResponse(BaseModel):
    items: list[StockMovementItemResponse]
    pagination: PaginationMetadata
