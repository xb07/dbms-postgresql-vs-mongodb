import unittest

from fastapi.testclient import TestClient

from app.main import app
from app.repositories.product_repository import ProductRepository
from app.routes.products import get_product_service
from app.schemas.product import (
    CategorySummary,
    PaginationMetadata,
    ProductCreateRequest,
    ProductListResponse,
    ProductResponse,
)


def product(
    product_id: int, sku: str, name: str, *, category_id: int, price_vnd: int, stock_qty: int
) -> ProductResponse:
    return ProductResponse(
        product_id=product_id,
        sku=sku,
        name=name,
        price_vnd=price_vnd,
        stock_qty=stock_qty,
        category=CategorySummary(category_id=category_id, name=f"Category {category_id}"),
    )


class FakeProductService:
    products = [
        product(1, "SKU-ALPHA", "Alpha Phone", category_id=3, price_vnd=100_000, stock_qty=25),
        product(2, "SKU-BETA", "Beta Laptop", category_id=3, price_vnd=200_000, stock_qty=0),
        product(3, "SKU-GAMMA", "Gamma Camera", category_id=4, price_vnd=300_000, stock_qty=10),
    ]
    deleted_ids: set[int] = set()

    def list_products(
        self, *, page: int, page_size: int, keyword: str | None, category_id=None,
        min_price=None, max_price=None, in_stock=False,
    ):
        matches = self.products
        if keyword:
            needle = keyword.lower()
            matches = [item for item in matches if needle in item.sku.lower() or needle in item.name.lower()]
        if category_id is not None:
            matches = [item for item in matches if item.category.category_id == category_id]
        if min_price is not None:
            matches = [item for item in matches if item.price_vnd >= min_price]
        if max_price is not None:
            matches = [item for item in matches if item.price_vnd <= max_price]
        if in_stock:
            matches = [item for item in matches if item.stock_qty > 0]
        start = (page - 1) * page_size
        return ProductListResponse(
            items=matches[start : start + page_size],
            pagination=PaginationMetadata.from_total(page=page, page_size=page_size, total_items=len(matches)),
        )

    def get_product(self, product_id: int):
        if product_id in self.deleted_ids:
            from fastapi import HTTPException
            raise HTTPException(status_code=404, detail="Product not found")
        for item in self.products:
            if item.product_id == product_id:
                return item
        from fastapi import HTTPException
        raise HTTPException(status_code=404, detail="Product not found")

    def create_product(self, request: ProductCreateRequest):
        from fastapi import HTTPException

        if request.sku == "SKU-ALPHA":
            raise HTTPException(status_code=409, detail="A product with this SKU already exists")
        if request.category_id == 999:
            raise HTTPException(status_code=404, detail="Category not found")
        return product(
            1001,
            request.sku,
            request.name,
            category_id=request.category_id,
            price_vnd=request.price_vnd,
            stock_qty=request.stock_qty,
        )

    def update_product(self, product_id, update):
        from fastapi import HTTPException

        if product_id in self.deleted_ids:
            raise HTTPException(status_code=404, detail="Product not found")
        original = next((item for item in self.products if item.product_id == product_id), None)
        if original is None:
            raise HTTPException(status_code=404, detail="Product not found")
        changes = update.model_dump(exclude_unset=True)
        if changes.get("category_id") == 999:
            raise HTTPException(status_code=404, detail="Category not found")
        category_id = changes.get("category_id", original.category.category_id)
        return product(
            product_id,
            original.sku,
            changes.get("name", original.name),
            category_id=category_id,
            price_vnd=changes.get("price_vnd", original.price_vnd),
            stock_qty=original.stock_qty,
        )

    def delete_product(self, product_id):
        from fastapi import HTTPException

        if product_id in self.deleted_ids or not any(item.product_id == product_id for item in self.products):
            raise HTTPException(status_code=404, detail="Product not found")
        if product_id == 1:
            raise HTTPException(status_code=409, detail="Product cannot be deleted because it has order references")
        if product_id == 2:
            raise HTTPException(status_code=409, detail="Product cannot be deleted because it has stock movement history")
        self.deleted_ids.add(product_id)


class ProductRouteTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        app.dependency_overrides[get_product_service] = FakeProductService
        cls.client = TestClient(app)

    @classmethod
    def tearDownClass(cls):
        app.dependency_overrides.clear()

    def setUp(self):
        FakeProductService.deleted_ids = set()

    def test_list_products_and_pagination(self):
        response = self.client.get("/api/products?page=2&page_size=1")
        self.assertEqual(response.status_code, 200)
        body = response.json()
        self.assertEqual(body["items"][0]["product_id"], 2)
        self.assertEqual(body["pagination"], {"page": 2, "page_size": 1, "total_items": 3, "total_pages": 3})

    def test_search_by_sku_and_name_and_empty_results(self):
        self.assertEqual(self.client.get("/api/products?keyword=SKU-BETA").json()["items"][0]["sku"], "SKU-BETA")
        self.assertEqual(self.client.get("/api/products?keyword=phone").json()["items"][0]["name"], "Alpha Phone")
        empty = self.client.get("/api/products?keyword=missing")
        self.assertEqual(empty.status_code, 200)
        self.assertEqual(empty.json()["items"], [])
        self.assertEqual(empty.json()["pagination"]["total_items"], 0)

    def test_product_detail_and_not_found(self):
        detail = self.client.get("/api/products/1")
        self.assertEqual(detail.status_code, 200)
        self.assertEqual(detail.json()["category"]["name"], "Category 3")
        self.assertEqual(self.client.get("/api/products/999").status_code, 404)

    def test_invalid_pagination_is_rejected(self):
        self.assertEqual(self.client.get("/api/products?page=0").status_code, 422)
        self.assertEqual(self.client.get("/api/products?page_size=101").status_code, 422)

    def test_health_endpoint_remains_available(self):
        self.assertEqual(self.client.get("/api/health").status_code, 200)

    def test_create_product_returns_generated_id(self):
        response = self.client.post(
            "/api/products",
            json={
                "product_id": 1,
                "sku": "SKU-NEW",
                "name": "New Product",
                "price_vnd": 500_000,
                "category_id": 3,
            },
        )
        self.assertEqual(response.status_code, 201)
        self.assertEqual(response.json()["product_id"], 1001)
        self.assertEqual(response.json()["stock_qty"], 0)

        explicit_zero = self.client.post(
            "/api/products",
            json={
                "sku": "SKU-ZERO-STOCK",
                "name": "Zero Stock Product",
                "price_vnd": 500_000,
                "category_id": 3,
                "stock_qty": 0,
            },
        )
        self.assertEqual(explicit_zero.status_code, 201)
        self.assertEqual(explicit_zero.json()["stock_qty"], 0)

    def test_create_product_duplicate_and_category_errors(self):
        duplicate = self.client.post(
            "/api/products",
            json={"sku": "SKU-ALPHA", "name": "Duplicate", "price_vnd": 1, "category_id": 3},
        )
        self.assertEqual(duplicate.status_code, 409)
        invalid_category = self.client.post(
            "/api/products",
            json={"sku": "SKU-CAT", "name": "Category Test", "price_vnd": 1, "category_id": 999},
        )
        self.assertEqual(invalid_category.status_code, 404)

    def test_create_product_payload_validation(self):
        base = {"sku": "SKU-VALID", "name": "Valid", "price_vnd": 1, "category_id": 3}
        for payload in (
            {**base, "price_vnd": 0},
            {**base, "price_vnd": -1},
            {**base, "stock_qty": 1},
            {**base, "name": "   "},
            {"sku": "SKU-MISSING"},
        ):
            self.assertEqual(self.client.post("/api/products", json=payload).status_code, 422)

    def test_patch_updates_selected_fields_and_retains_others(self):
        name = self.client.patch("/api/products/1", json={"name": "Renamed"})
        self.assertEqual(name.status_code, 200)
        self.assertEqual(name.json()["name"], "Renamed")
        self.assertEqual(name.json()["price_vnd"], 100_000)
        self.assertEqual(name.json()["stock_qty"], 25)
        price = self.client.patch("/api/products/1", json={"price_vnd": 150_000})
        self.assertEqual(price.json()["price_vnd"], 150_000)
        category = self.client.patch("/api/products/1", json={"category_id": 4})
        self.assertEqual(category.json()["category"]["category_id"], 4)
        multiple = self.client.patch("/api/products/1", json={"name": "Both", "price_vnd": 200_000, "category_id": 4})
        self.assertEqual(multiple.status_code, 200)
        self.assertEqual(multiple.json()["stock_qty"], 25)

    def test_patch_validation_and_missing_resources(self):
        self.assertEqual(self.client.patch("/api/products/999", json={"name": "Missing"}).status_code, 404)
        self.assertEqual(self.client.patch("/api/products/1", json={"category_id": 999}).status_code, 404)
        for payload in ({"price_vnd": 0}, {"price_vnd": -1}, {"name": "  "}, {}, {"stock_qty": 0}, {"sku": "NEW"}, {"product_id": 2}):
            self.assertEqual(self.client.patch("/api/products/1", json=payload).status_code, 422)

    def test_delete_product_reference_rules_and_repeat_delete(self):
        self.assertEqual(self.client.delete("/api/products/999").status_code, 404)
        self.assertEqual(self.client.delete("/api/products/1").status_code, 409)
        self.assertEqual(self.client.delete("/api/products/2").status_code, 409)
        self.assertEqual(self.client.delete("/api/products/3").status_code, 204)
        self.assertEqual(self.client.get("/api/products/3").status_code, 404)
        self.assertEqual(self.client.delete("/api/products/3").status_code, 404)

    def test_category_and_price_filters_are_inclusive(self):
        self.assertEqual(
            [item["product_id"] for item in self.client.get("/api/products?category_id=3").json()["items"]],
            [1, 2],
        )
        self.assertEqual(
            [item["product_id"] for item in self.client.get("/api/products?min_price=200000").json()["items"]],
            [2, 3],
        )
        self.assertEqual(
            [item["product_id"] for item in self.client.get("/api/products?max_price=200000").json()["items"]],
            [1, 2],
        )
        self.assertEqual(
            [item["product_id"] for item in self.client.get("/api/products?min_price=200000&max_price=200000").json()["items"]],
            [2],
        )

    def test_stock_and_composite_filters(self):
        self.assertEqual(
            [item["product_id"] for item in self.client.get("/api/products?in_stock=true").json()["items"]],
            [1, 3],
        )
        self.assertEqual(
            [item["product_id"] for item in self.client.get("/api/products?in_stock=false").json()["items"]],
            [1, 2, 3],
        )
        composite = self.client.get(
            "/api/products?keyword=alpha&category_id=3&min_price=100000&max_price=100000&in_stock=true"
        )
        self.assertEqual([item["product_id"] for item in composite.json()["items"]], [1])

    def test_filtered_empty_range_validation_and_pagination(self):
        empty = self.client.get("/api/products?category_id=999")
        self.assertEqual(empty.status_code, 200)
        self.assertEqual(empty.json()["pagination"]["total_items"], 0)
        self.assertEqual(self.client.get("/api/products?min_price=300000&max_price=100000").status_code, 422)
        paginated = self.client.get("/api/products?category_id=3&page=2&page_size=1")
        self.assertEqual(paginated.json()["items"][0]["product_id"], 2)
        self.assertEqual(paginated.json()["pagination"]["total_items"], 2)


class RecordingCursor:
    def __init__(self):
        self.executed = []

    def __enter__(self):
        return self

    def __exit__(self, *args):
        return False

    def execute(self, sql, params):
        self.executed.append((sql, params))

    def fetchone(self):
        return {"total_items": 1}

    def fetchall(self):
        return []


class RecordingConnection:
    def __init__(self):
        self.recording_cursor = RecordingCursor()

    def cursor(self, **_kwargs):
        return self.recording_cursor


class ProductRepositoryTests(unittest.TestCase):
    def test_list_uses_bound_keyword_for_consistent_count_and_data_queries(self):
        connection = RecordingConnection()
        ProductRepository().list_products(
            connection,
            page=3,
            page_size=10,
            keyword="O'Reilly",
            category_id=7,
            min_price=10,
            max_price=20,
            in_stock=True,
        )

        count_sql, count_params = connection.recording_cursor.executed[0]
        data_sql, data_params = connection.recording_cursor.executed[1]
        expected_filter = "(p.sku ILIKE %s OR p.name ILIKE %s) AND p.category_id = %s AND p.price_vnd >= %s AND p.price_vnd <= %s AND p.stock_qty > 0"
        self.assertIn(expected_filter, count_sql)
        self.assertIn(expected_filter, data_sql)
        self.assertEqual(count_params, ("%O'Reilly%", "%O'Reilly%", 7, 10, 20))
        self.assertEqual(data_params, ("%O'Reilly%", "%O'Reilly%", 7, 10, 20, 10, 20))

    def test_create_uses_bound_values_and_does_not_accept_a_product_id(self):
        connection = RecordingConnection()
        ProductRepository().create_product(
            connection,
            sku="SKU-NEW",
            name="New Product",
            price_vnd=100,
            category_id=3,
            stock_qty=0,
        )
        sql, params = connection.recording_cursor.executed[0]
        self.assertIn("INSERT INTO products (category_id, sku, name, price_vnd, stock_qty, created_at)", sql)
        self.assertNotIn("product_id", sql.split("RETURNING")[0])
        self.assertEqual(params, ("SKU-NEW", "New Product", 100, 0, 3))


if __name__ == "__main__":
    unittest.main()
