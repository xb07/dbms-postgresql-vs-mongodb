from fastapi import HTTPException, status
from psycopg.errors import ForeignKeyViolation, UniqueViolation

from app.core.database import get_db_connection
from app.repositories.product_repository import ProductRepository
from app.schemas.product import (
    PaginationMetadata,
    ProductCreateRequest,
    ProductListResponse,
    ProductResponse,
    ProductUpdateRequest,
)


class ProductService:
    def __init__(self, repository: ProductRepository | None = None) -> None:
        self._repository = repository or ProductRepository()

    @staticmethod
    def _to_response(row: dict) -> ProductResponse:
        return ProductResponse(
            product_id=row["product_id"],
            sku=row["sku"],
            name=row["name"],
            price_vnd=row["price_vnd"],
            stock_qty=row["stock_qty"],
            category={"category_id": row["category_id"], "name": row["category_name"]},
        )

    def list_products(
        self,
        *,
        page: int,
        page_size: int,
        keyword: str | None,
        category_id: int | None = None,
        min_price: int | None = None,
        max_price: int | None = None,
        in_stock: bool = False,
    ) -> ProductListResponse:
        normalized_keyword = keyword.strip() if keyword else None
        with get_db_connection() as connection:
            rows, total_items = self._repository.list_products(
                connection,
                page=page,
                page_size=page_size,
                keyword=normalized_keyword or None,
                category_id=category_id,
                min_price=min_price,
                max_price=max_price,
                in_stock=in_stock,
            )
        return ProductListResponse(
            items=[self._to_response(row) for row in rows],
            pagination=PaginationMetadata.from_total(
                page=page, page_size=page_size, total_items=total_items
            ),
        )

    def get_product(self, product_id: int) -> ProductResponse:
        with get_db_connection() as connection:
            row = self._repository.get_product(connection, product_id)
        if row is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Product not found",
            )
        return self._to_response(row)

    def create_product(self, product: ProductCreateRequest) -> ProductResponse:
        try:
            with get_db_connection() as connection:
                row = self._repository.create_product(
                    connection,
                    sku=product.sku,
                    name=product.name,
                    price_vnd=product.price_vnd,
                    category_id=product.category_id,
                    stock_qty=product.stock_qty,
                )
        except UniqueViolation as error:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="A product with this SKU already exists",
            ) from error
        if row is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Category not found",
            )
        return self._to_response(row)

    def update_product(self, product_id: int, update: ProductUpdateRequest) -> ProductResponse:
        changes = update.model_dump(exclude_unset=True)
        with get_db_connection() as connection:
            if not self._repository.product_exists_for_update(connection, product_id):
                raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Product not found")
            category_id = changes.get("category_id")
            if category_id is not None and not self._repository.category_exists(connection, category_id):
                raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Category not found")
            row = self._repository.update_product(connection, product_id=product_id, changes=changes)
        if row is None:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Product not found")
        return self._to_response(row)

    def delete_product(self, product_id: int) -> None:
        try:
            with get_db_connection() as connection:
                reason = self._repository.delete_product(connection, product_id)
        except ForeignKeyViolation as error:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="Product cannot be deleted because it has existing references",
            ) from error
        if reason == "not_found":
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Product not found")
        if reason == "order_items":
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="Product cannot be deleted because it has order references",
            )
        if reason == "stock_movements":
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="Product cannot be deleted because it has stock movement history",
            )
