\set ON_ERROR_STOP on
-- Chạy psql tại thư mục gốc dự án: psql -d dbms_sales_btl -f postgresql/load_50000.sql
\i postgresql/schema.sql
\copy categories FROM 'data/50000/postgresql/categories.csv' WITH (FORMAT csv, HEADER true)
\copy customers FROM 'data/50000/postgresql/customers.csv' WITH (FORMAT csv, HEADER true)
\copy products FROM 'data/50000/postgresql/products.csv' WITH (FORMAT csv, HEADER true)
\copy orders FROM 'data/50000/postgresql/orders.csv' WITH (FORMAT csv, HEADER true)
\copy order_items FROM 'data/50000/postgresql/order_items.csv' WITH (FORMAT csv, HEADER true)
\copy stock_movements FROM 'data/50000/postgresql/stock_movements.csv' WITH (FORMAT csv, HEADER true)
ANALYZE;
\i postgresql/validate.sql
