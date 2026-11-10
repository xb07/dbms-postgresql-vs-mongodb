from fastapi import HTTPException, status
from psycopg.errors import UniqueViolation

from app.core.database import get_db_connection
from app.repositories.customer_repository import CustomerRepository
from app.schemas.customer import (
    CustomerCreateRequest,
    CustomerOrderHistoryResponse,
    CustomerOrderResponse,
    CustomerResponse,
    CustomerUpdateRequest,
)


class CustomerService:
    def __init__(self, repository: CustomerRepository | None = None) -> None:
        self._repository = repository or CustomerRepository()

    @staticmethod
    def _customer_response(row: dict) -> CustomerResponse:
        return CustomerResponse(**row)

    def create_customer(self, customer: CustomerCreateRequest) -> CustomerResponse:
        try:
            with get_db_connection() as connection:
                row = self._repository.create_customer(connection, **customer.model_dump())
        except UniqueViolation as error:
            raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Email already exists") from error
        return self._customer_response(row)

    def get_customer(self, customer_id: int) -> CustomerResponse:
        with get_db_connection() as connection:
            row = self._repository.get_customer(connection, customer_id)
        if row is None:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Customer not found")
        return self._customer_response(row)

    def update_customer(self, customer_id: int, update: CustomerUpdateRequest) -> CustomerResponse:
        changes = update.model_dump(exclude_unset=True)
        try:
            with get_db_connection() as connection:
                if not self._repository.customer_exists(connection, customer_id):
                    raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Customer not found")
                row = self._repository.update_customer(connection, customer_id=customer_id, changes=changes)
        except UniqueViolation as error:
            raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Email already exists") from error
        if row is None:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Customer not found")
        return self._customer_response(row)

    def get_customer_orders(self, customer_id: int) -> CustomerOrderHistoryResponse:
        with get_db_connection() as connection:
            if not self._repository.customer_exists(connection, customer_id):
                raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Customer not found")
            rows = self._repository.list_customer_orders(connection, customer_id)
        return CustomerOrderHistoryResponse(
            customer_id=customer_id,
            items=[CustomerOrderResponse(**row) for row in rows],
        )
