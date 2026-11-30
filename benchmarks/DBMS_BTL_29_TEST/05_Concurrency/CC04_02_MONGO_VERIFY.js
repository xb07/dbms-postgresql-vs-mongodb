// READ ONLY. Paste into Compass shell >_.
const cc04db = db.getSiblingDB('dbms_sales_btl');
printjson(cc04db.products.findOne({_id:1},{stock_qty:1,price_vnd:1}));
// Expected _id=1 stock_qty=10 (after both CC04 sessions aborted).
