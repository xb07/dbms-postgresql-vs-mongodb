from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Path

from app.schemas.product import (
    CategoryIdParam,
    InStockParam,
    KeywordParam,
    MaxPriceParam,
    MinPriceParam,
    PageParam,
    PageSizeParam,
    ProductCreateRequest,
    ProductListResponse,
    ProductResponse,
    ProductUpdateRequest,
)
from app.services.product_service import ProductService

router = APIRouter(prefix="/products", tags=["Products"])


def get_product_service() -> ProductService:
    return ProductService()


@router.post("", response_model=ProductResponse, status_code=201)
def create_product(
    product: ProductCreateRequest,
    service: ProductService = Depends(get_product_service),
) -> ProductResponse:
    return service.create_product(product)


@router.patch("/{product_id}", response_model=ProductResponse)
def update_product(
    product_id: Annotated[int, Path(ge=1)],
    product: ProductUpdateRequest,
    service: ProductService = Depends(get_product_service),
) -> ProductResponse:
    return service.update_product(product_id, product)


@router.delete("/{product_id}", status_code=204)
def delete_product(
    product_id: Annotated[int, Path(ge=1)],
    service: ProductService = Depends(get_product_service),
) -> None:
    service.delete_product(product_id)


@router.get("", response_model=ProductListResponse)
def list_products(
    page: PageParam = 1,
    page_size: PageSizeParam = 20,
    keyword: KeywordParam = None,
    category_id: CategoryIdParam = None,
    min_price: MinPriceParam = None,
    max_price: MaxPriceParam = None,
    in_stock: InStockParam = False,
    service: ProductService = Depends(get_product_service),
) -> ProductListResponse:
    if min_price is not None and max_price is not None and min_price > max_price:
        raise HTTPException(
            status_code=422,
            detail="min_price must be less than or equal to max_price",
        )
    return service.list_products(
        page=page,
        page_size=page_size,
        keyword=keyword,
        category_id=category_id,
        min_price=min_price,
        max_price=max_price,
        in_stock=in_stock,
    )


@router.get("/{product_id}", response_model=ProductResponse)
def get_product(
    product_id: Annotated[int, Path(ge=1)],
    service: ProductService = Depends(get_product_service),
) -> ProductResponse:
    return service.get_product(product_id)
