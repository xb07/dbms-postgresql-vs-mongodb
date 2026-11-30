-- Chỉ dùng với database dành riêng cho BTL: sẽ xóa 6 bảng nếu đã có.
DROP TABLE IF EXISTS order_items, stock_movements, orders, products, customers, categories CASCADE;

CREATE TABLE categories (
    category_id INTEGER PRIMARY KEY,
    name TEXT NOT NULL
);
CREATE TABLE customers (
    customer_id INTEGER PRIMARY KEY,
    full_name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    phone TEXT NOT NULL,
    city TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL
);
CREATE TABLE products (
    product_id INTEGER PRIMARY KEY,
    category_id INTEGER NOT NULL REFERENCES categories(category_id),
    sku TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    price_vnd BIGINT NOT NULL CHECK (price_vnd > 0),
    stock_qty INTEGER NOT NULL CHECK (stock_qty >= 0),
    created_at TIMESTAMPTZ NOT NULL
);
CREATE TABLE orders (
    order_id INTEGER PRIMARY KEY,
    customer_id INTEGER NOT NULL REFERENCES customers(customer_id),
    ordered_at TIMESTAMPTZ NOT NULL,
    status TEXT NOT NULL CHECK (status IN ('COMPLETED','PENDING','CANCELLED')),
    total_vnd BIGINT NOT NULL CHECK (total_vnd >= 0)
);
CREATE TABLE order_items (
    order_item_id INTEGER PRIMARY KEY,
    order_id INTEGER NOT NULL REFERENCES orders(order_id),
    product_id INTEGER NOT NULL REFERENCES products(product_id),
    quantity INTEGER NOT NULL CHECK (quantity > 0),
    unit_price_vnd BIGINT NOT NULL CHECK (unit_price_vnd > 0),
    line_total_vnd BIGINT NOT NULL CHECK (line_total_vnd = unit_price_vnd * quantity)
);
CREATE TABLE stock_movements (
    movement_id INTEGER PRIMARY KEY,
    product_id INTEGER NOT NULL REFERENCES products(product_id),
    occurred_at TIMESTAMPTZ NOT NULL,
    movement_type TEXT NOT NULL CHECK (movement_type IN ('RECEIPT','ADJUST_IN','ADJUST_OUT')),
    quantity INTEGER NOT NULL CHECK (quantity > 0),
    stock_before INTEGER NOT NULL CHECK (stock_before >= 0),
    stock_after INTEGER NOT NULL CHECK (stock_after >= 0),
    reference_code TEXT NOT NULL UNIQUE,
    CONSTRAINT ck_movement_math CHECK (
        (movement_type IN ('RECEIPT','ADJUST_IN') AND stock_after = stock_before + quantity)
        OR (movement_type = 'ADJUST_OUT' AND stock_after = stock_before - quantity)
    )
);
-- KHÔNG tạo thêm index truy vấn: dùng để đo trước/sau khi đánh index.
-- PRIMARY KEY/UNIQUE vẫn có index mặc định.
