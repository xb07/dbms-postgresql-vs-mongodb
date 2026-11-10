-- 002_add_sequences_and_defaults.sql
-- Create PostgreSQL sequences and bind them as column defaults for auto-incrementing primary keys.
-- All existing IDs are preserved. Next generated ID will be MAX(id) + 1.

-- 1. customers (customer_id)
CREATE SEQUENCE IF NOT EXISTS customers_customer_id_seq;
ALTER TABLE customers ALTER COLUMN customer_id SET DEFAULT nextval('customers_customer_id_seq');
ALTER SEQUENCE customers_customer_id_seq OWNED BY customers.customer_id;
SELECT setval('customers_customer_id_seq', COALESCE((SELECT MAX(customer_id) FROM customers), 0));

-- 2. products (product_id)
CREATE SEQUENCE IF NOT EXISTS products_product_id_seq;
ALTER TABLE products ALTER COLUMN product_id SET DEFAULT nextval('products_product_id_seq');
ALTER SEQUENCE products_product_id_seq OWNED BY products.product_id;
SELECT setval('products_product_id_seq', COALESCE((SELECT MAX(product_id) FROM products), 0));

-- 3. orders (order_id)
CREATE SEQUENCE IF NOT EXISTS orders_order_id_seq;
ALTER TABLE orders ALTER COLUMN order_id SET DEFAULT nextval('orders_order_id_seq');
ALTER SEQUENCE orders_order_id_seq OWNED BY orders.order_id;
SELECT setval('orders_order_id_seq', COALESCE((SELECT MAX(order_id) FROM orders), 0));

-- 4. order_items (order_item_id)
CREATE SEQUENCE IF NOT EXISTS order_items_order_item_id_seq;
ALTER TABLE order_items ALTER COLUMN order_item_id SET DEFAULT nextval('order_items_order_item_id_seq');
ALTER SEQUENCE order_items_order_item_id_seq OWNED BY order_items.order_item_id;
SELECT setval('order_items_order_item_id_seq', COALESCE((SELECT MAX(order_item_id) FROM order_items), 0));

-- 5. stock_movements (movement_id)
CREATE SEQUENCE IF NOT EXISTS stock_movements_movement_id_seq;
ALTER TABLE stock_movements ALTER COLUMN movement_id SET DEFAULT nextval('stock_movements_movement_id_seq');
ALTER SEQUENCE stock_movements_movement_id_seq OWNED BY stock_movements.movement_id;
SELECT setval('stock_movements_movement_id_seq', COALESCE((SELECT MAX(movement_id) FROM stock_movements), 0));

