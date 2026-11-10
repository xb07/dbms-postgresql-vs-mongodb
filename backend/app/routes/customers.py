from typing import Annotated

from fastapi import APIRouter, Depends, Path

from app.schemas.customer import (
    CustomerCreateRequest,
    CustomerOrderHistoryResponse,
    CustomerResponse,
    CustomerUpdateRequest,
)
from app.services.customer_service import CustomerService

router = APIRouter(prefix="/customers", tags=["Customers"])


def get_customer_service() -> CustomerService:
    return CustomerService()


@router.post("", response_model=CustomerResponse, status_code=201)
def create_customer(
    customer: CustomerCreateRequest,
    service: CustomerService = Depends(get_customer_service),
) -> CustomerResponse:
    return service.create_customer(customer)


@router.patch("/{customer_id}", response_model=CustomerResponse)
def update_customer(
    customer_id: Annotated[int, Path(ge=1)],
    customer: CustomerUpdateRequest,
    service: CustomerService = Depends(get_customer_service),
) -> CustomerResponse:
    return service.update_customer(customer_id, customer)


@router.get("/{customer_id}", response_model=CustomerResponse)
def get_customer(
    customer_id: Annotated[int, Path(ge=1)],
    service: CustomerService = Depends(get_customer_service),
) -> CustomerResponse:
    return service.get_customer(customer_id)


@router.get("/{customer_id}/orders", response_model=CustomerOrderHistoryResponse)
def get_customer_orders(
    customer_id: Annotated[int, Path(ge=1)],
    service: CustomerService = Depends(get_customer_service),
) -> CustomerOrderHistoryResponse:
    return service.get_customer_orders(customer_id)
