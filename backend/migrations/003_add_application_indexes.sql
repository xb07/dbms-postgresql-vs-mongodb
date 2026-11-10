-- 003_add_application_indexes.sql
-- Application-specific indexes specified in huongdan.md for query performance.
-- Avoids duplicate indexes already covered by primary keys and unique constraints.

-- 1. Index for customer order history lookup and filtering (FR06, FR08)
CREATE INDEX IF NOT EXISTS idx_orders_customer_date
    ON orders (customer_id, ordered_at DESC);

-- 2. Index for order status filtering and revenue reporting (FR08, FR12)
CREATE INDEX IF NOT EXISTS idx_orders_status_date
    ON orders (status, ordered_at DESC);

-- 3. Foreign key index for JOINing orders to order_items (FR08)
CREATE INDEX IF NOT EXISTS idx_order_items_order_id
    ON order_items (order_id);

-- 4. Foreign key index for checking product references during deletion (FR05)
CREATE INDEX IF NOT EXISTS idx_order_items_product_id
    ON order_items (product_id);

-- 5. Composite index for filtering products by category and price range (FR01, FR02)
CREATE INDEX IF NOT EXISTS idx_products_category_price
    ON products (category_id, price_vnd);

-- 6. Index for stock movements history filtering by product and time (FR11)
CREATE INDEX IF NOT EXISTS idx_stock_movements_product_date
    ON stock_movements (product_id, occurred_at DESC);

