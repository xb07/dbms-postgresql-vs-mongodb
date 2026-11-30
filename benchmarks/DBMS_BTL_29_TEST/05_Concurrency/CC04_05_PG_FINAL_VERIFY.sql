-- READ ONLY: Run after BOTH sessions have rolled back.
SELECT current_database() AS db_name, product_id, stock_qty
FROM products WHERE product_id=1;
-- Expected stock_qty=10. Run CC02 only after this check passes.
