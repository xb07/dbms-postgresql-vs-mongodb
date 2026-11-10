from math import ceil
from typing import Annotated

from fastapi import Query
from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator

from app.schemas.money import MoneyValue


class CategorySummary(BaseModel):
    category_id: int
    name: str


class ProductResponse(BaseModel):
    product_id: int
    sku: str
    name: str
    price_vnd: MoneyValue
    stock_qty: int
    category: CategorySummary


class PaginationMetadata(BaseModel):
    page: int
    page_size: int
    total_items: int
    total_pages: int

    @classmethod
    def from_total(cls, *, page: int, page_size: int, total_items: int) -> "PaginationMetadata":
        return cls(
            page=page,
            page_size=page_size,
            total_items=total_items,
            total_pages=ceil(total_items / page_size) if total_items else 0,
        )


class ProductListResponse(BaseModel):
    items: list[ProductResponse]
    pagination: PaginationMetadata


class ProductCreateRequest(BaseModel):
    sku: str = Field(min_length=1, max_length=255)
    name: str = Field(min_length=1, max_length=255)
    price_vnd: int = Field(gt=0)
    category_id: int = Field(ge=1)
    stock_qty: int = Field(default=0, ge=0, le=0)

    @field_validator("sku", "name")
    @classmethod
    def required_text_must_not_be_blank(cls, value: str) -> str:
        value = value.strip()
        if not value:
            raise ValueError("must not be blank")
        return value


class ProductUpdateRequest(BaseModel):
    """Partial product update. Inventory and SKU are intentionally immutable here."""

    model_config = ConfigDict(extra="forbid")

    name: str | None = Field(default=None, max_length=255)
    price_vnd: int | None = Field(default=None, gt=0)
    category_id: int | None = Field(default=None, ge=1)

    @field_validator("name")
    @classmethod
    def update_name_must_not_be_blank(cls, value: str | None) -> str | None:
        if value is None:
            return value
        value = value.strip()
        if not value:
            raise ValueError("must not be blank")
        return value

    @model_validator(mode="after")
    def validate_partial_update(self) -> "ProductUpdateRequest":
        if not self.model_fields_set:
            raise ValueError("at least one editable field must be supplied")
        for field_name in self.model_fields_set:
            if getattr(self, field_name) is None:
                raise ValueError(f"{field_name} must not be null")
        return self


PageParam = Annotated[int, Query(ge=1, description="One-based page number")]
PageSizeParam = Annotated[int, Query(ge=1, le=100, description="Items per page (maximum 100)")]
KeywordParam = Annotated[str | None, Query(max_length=255, description="Case-insensitive SKU or name search")]
CategoryIdParam = Annotated[int | None, Query(ge=1, description="Product category ID")]
MinPriceParam = Annotated[int | None, Query(description="Inclusive minimum price in VND")]
MaxPriceParam = Annotated[int | None, Query(description="Inclusive maximum price in VND")]
InStockParam = Annotated[bool, Query(description="When true, only return products with stock_qty greater than zero")]
