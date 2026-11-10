import unittest

from pydantic import BaseModel

from app.schemas.money import MAX_SAFE_JSON_INTEGER, MoneyValue
from app.schemas.product import ProductResponse


class MoneySerializationTests(unittest.TestCase):
    def test_money_keeps_safe_values_numeric_and_serializes_unsafe_values_exactly(self):
        class MoneyEnvelope(BaseModel):
            amount: MoneyValue

        self.assertEqual(
            MoneyEnvelope(amount=MAX_SAFE_JSON_INTEGER).model_dump(mode="json"),
            {"amount": MAX_SAFE_JSON_INTEGER},
        )
        unsafe_value = MAX_SAFE_JSON_INTEGER + 10
        self.assertEqual(
            MoneyEnvelope(amount=unsafe_value).model_dump(mode="json"),
            {"amount": str(unsafe_value)},
        )

    def test_product_response_preserves_large_bigint_price(self):
        unsafe_value = 9_223_372_036_854_775_807
        response = ProductResponse(
            product_id=1,
            sku="SKU-1",
            name="Product",
            price_vnd=unsafe_value,
            stock_qty=1,
            category={"category_id": 1, "name": "Category"},
        )
        self.assertEqual(response.model_dump(mode="json")["price_vnd"], str(unsafe_value))
