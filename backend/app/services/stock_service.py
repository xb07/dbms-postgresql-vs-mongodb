from uuid import uuid4

from fastapi import HTTPException, status

from app.core.database import get_db_connection
from app.repositories.stock_repository import StockRepository
from app.schemas.product import PaginationMetadata
from app.schemas.stock import (
    StockAdjustmentRequest,
    StockAdjustmentResponse,
    StockReceiptRequest,
    StockReceiptResponse,
    StockMovementItemResponse,
    StockMovementListResponse,
)


class StockService:
    _MAX_INTEGER = 2_147_483_647

    def __init__(self, repository: StockRepository | None = None) -> None:
        self._repository = repository or StockRepository()

    def _apply_movement(self, *, product_id: int, quantity: int, movement_type: str):
        with get_db_connection() as connection:
            product = self._repository.lock_product(connection, product_id)
            if product is None:
                raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Product not found")

            stock_before = product["stock_qty"]
            if movement_type == "ADJUST_OUT" and quantity > stock_before:
                raise HTTPException(
                    status_code=status.HTTP_409_CONFLICT,
                    detail="Adjustment would make stock negative",
                )
            if movement_type in ("RECEIPT", "ADJUST_IN") and stock_before > self._MAX_INTEGER - quantity:
                raise HTTPException(
                    status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                    detail="Stock quantity exceeds the supported INTEGER range",
                )
            stock_after = stock_before - quantity if movement_type == "ADJUST_OUT" else stock_before + quantity

            self._repository.update_stock(
                connection, product_id=product_id, stock_after=stock_after
            )
            movement_args = dict(
                product_id=product_id,
                quantity=quantity,
                stock_before=stock_before,
                stock_after=stock_after,
                reference_code=f"{movement_type}-{uuid4().hex}",
            )
            if movement_type == "RECEIPT":
                movement = self._repository.create_receipt(connection, **movement_args)
            else:
                movement = self._repository.create_adjustment(
                    connection, movement_type=movement_type, **movement_args
                )

        return product, movement

    def receive_stock(self, request: StockReceiptRequest) -> StockReceiptResponse:
        product, movement = self._apply_movement(
            product_id=request.product_id, quantity=request.quantity, movement_type="RECEIPT"
        )

        return StockReceiptResponse(
            **movement,
            sku=product["sku"],
            name=product["name"],
        )

    def adjust_stock(self, request: StockAdjustmentRequest) -> StockAdjustmentResponse:
        product, movement = self._apply_movement(
            product_id=request.product_id,
            quantity=request.quantity,
            movement_type=request.adjustment_type,
        )
        return StockAdjustmentResponse(
            movement_id=movement["movement_id"],
            product_id=movement["product_id"],
            sku=product["sku"],
            name=product["name"],
            adjustment_type=request.adjustment_type,
            quantity=movement["quantity"],
            stock_before=movement["stock_before"],
            stock_after=movement["stock_after"],
            occurred_at=movement["occurred_at"],
            reference_code=movement["reference_code"],
        )

    def list_movements(
        self,
        *,
        page: int,
        page_size: int,
        product_id: int | None,
        start_date,
        end_date,
        movement_type: str | None,
        reference_code: str | None,
    ) -> StockMovementListResponse:
        with get_db_connection() as connection:
            rows, total_items = self._repository.list_movements(
                connection,
                page=page,
                page_size=page_size,
                product_id=product_id,
                start_date=start_date,
                end_date=end_date,
                movement_type=movement_type,
                reference_code=reference_code,
            )
        return StockMovementListResponse(
            items=[StockMovementItemResponse(**row) for row in rows],
            pagination=PaginationMetadata.from_total(
                page=page, page_size=page_size, total_items=total_items
            ),
        )
