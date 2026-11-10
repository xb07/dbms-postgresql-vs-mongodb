from fastapi import HTTPException, status

from app.core.database import get_db_connection
from app.repositories.order_repository import OrderRepository
from app.schemas.order import (
    OrderCreateRequest,
    OrderItemResponse,
    OrderResponse,
    OrderListResponse, OrderListItemResponse, OrderCustomerResponse, PaginationMetadata,
    OrderDetailResponse, OrderDetailItemResponse, OrderProductResponse,
)


class OrderService:
    def __init__(self, repository: OrderRepository | None = None) -> None:
        self._repository = repository or OrderRepository()

    @staticmethod
    def _aggregate_items(order: OrderCreateRequest) -> dict[int, int]:
        quantities: dict[int, int] = {}
        for item in order.items:
            quantities[item.product_id] = quantities.get(item.product_id, 0) + item.quantity
        return quantities

    def create_order(self, order: OrderCreateRequest) -> OrderResponse:
        requested_quantities = self._aggregate_items(order)
        product_ids = sorted(requested_quantities)

        # A normal exit commits the pooled psycopg connection.  Any exception raised
        # inside this block (including the HTTP errors below) rolls back all writes.
        with get_db_connection() as connection:
            if not self._repository.customer_exists(connection, order.customer_id):
                raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Customer not found")

            locked_products = self._repository.lock_products(connection, product_ids)
            products_by_id = {row["product_id"]: row for row in locked_products}
            missing_product_ids = [product_id for product_id in product_ids if product_id not in products_by_id]
            if missing_product_ids:
                raise HTTPException(
                    status_code=status.HTTP_404_NOT_FOUND,
                    detail=f"Product not found: {missing_product_ids[0]}",
                )

            for product_id in product_ids:
                if products_by_id[product_id]["stock_qty"] < requested_quantities[product_id]:
                    raise HTTPException(
                        status_code=status.HTTP_409_CONFLICT,
                        detail=f"Insufficient stock for product {product_id}",
                    )

            line_items = [
                {
                    "product_id": product_id,
                    "quantity": requested_quantities[product_id],
                    "unit_price_vnd": products_by_id[product_id]["price_vnd"],
                    "line_total_vnd": requested_quantities[product_id]
                    * products_by_id[product_id]["price_vnd"],
                }
                for product_id in product_ids
            ]
            total_vnd = sum(item["line_total_vnd"] for item in line_items)
            created_order = self._repository.create_order(
                connection, customer_id=order.customer_id, total_vnd=total_vnd
            )
            self._repository.create_order_items(
                connection, order_id=created_order["order_id"], items=line_items
            )
            self._repository.deduct_stock(connection, line_items)

        return OrderResponse(
            **created_order,
            items=[OrderItemResponse(**item) for item in line_items],
        )

    def list_orders(self, *, page: int, page_size: int, status_filter: str | None,
                    customer_id: int | None, start_date, end_date) -> OrderListResponse:
        with get_db_connection() as connection:
            rows, total_items = self._repository.list_orders(
                connection, page=page, page_size=page_size, status_filter=status_filter,
                customer_id=customer_id, start_date=start_date, end_date=end_date,
            )
        items = [OrderListItemResponse(
            order_id=row["order_id"], ordered_at=row["ordered_at"], status=row["status"],
            total_vnd=row["total_vnd"], customer=OrderCustomerResponse(
                customer_id=row["customer_id"], full_name=row["full_name"], email=row["email"],
                phone=row["phone"], city=row["city"],
            ),
        ) for row in rows]
        return OrderListResponse(items=items, pagination=PaginationMetadata(
            page=page, page_size=page_size, total_items=total_items,
            total_pages=(total_items + page_size - 1) // page_size,
        ))

    def get_order(self, order_id: int) -> OrderDetailResponse:
        with get_db_connection() as connection:
            header = self._repository.get_order_header(connection, order_id)
            if header is None:
                raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Order not found")
            rows = self._repository.get_order_detail(connection, order_id)
        customer = OrderCustomerResponse(
            customer_id=header["customer_id"], full_name=header["full_name"],
            email=header["email"], phone=header["phone"], city=header["city"],
        )
        return OrderDetailResponse(
            order_id=header["order_id"], ordered_at=header["ordered_at"],
            status=header["status"], total_vnd=header["total_vnd"], customer=customer,
            items=[OrderDetailItemResponse(
                product=OrderProductResponse(product_id=row["product_id"], sku=row["sku"], name=row["product_name"]),
                quantity=row["quantity"], unit_price_vnd=row["unit_price_vnd"],
                line_total_vnd=row["line_total_vnd"],
            ) for row in rows],
        )
