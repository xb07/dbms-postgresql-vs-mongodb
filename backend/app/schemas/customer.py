from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator

from app.schemas.money import MoneyValue


class CustomerResponse(BaseModel):
    customer_id: int
    full_name: str
    email: str
    phone: str
    city: str
    created_at: datetime


class CustomerCreateRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    full_name: str = Field(min_length=1, max_length=255)
    email: str = Field(min_length=1, max_length=255)
    phone: str = Field(min_length=1, max_length=50)
    city: str = Field(min_length=1, max_length=255)

    @field_validator("full_name", "email", "phone", "city")
    @classmethod
    def required_text_must_not_be_blank(cls, value: str) -> str:
        value = value.strip()
        if not value:
            raise ValueError("must not be blank")
        return value


class CustomerUpdateRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    full_name: str | None = Field(default=None, max_length=255)
    email: str | None = Field(default=None, max_length=255)
    phone: str | None = Field(default=None, max_length=50)
    city: str | None = Field(default=None, max_length=255)

    @field_validator("full_name", "email", "phone", "city")
    @classmethod
    def update_text_must_not_be_blank(cls, value: str | None) -> str | None:
        if value is None:
            return value
        value = value.strip()
        if not value:
            raise ValueError("must not be blank")
        return value

    @model_validator(mode="after")
    def validate_partial_update(self) -> "CustomerUpdateRequest":
        if not self.model_fields_set:
            raise ValueError("at least one editable field must be supplied")
        for field_name in self.model_fields_set:
            if getattr(self, field_name) is None:
                raise ValueError(f"{field_name} must not be null")
        return self


class CustomerOrderResponse(BaseModel):
    order_id: int
    ordered_at: datetime
    status: str
    total_vnd: MoneyValue


class CustomerOrderHistoryResponse(BaseModel):
    customer_id: int
    items: list[CustomerOrderResponse]
