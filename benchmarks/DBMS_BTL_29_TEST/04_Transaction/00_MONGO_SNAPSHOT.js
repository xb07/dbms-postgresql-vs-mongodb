(() => {
 const d=db.getSiblingDB('dbms_sales_btl');
 print('PRODUCTS:');printjson(d.products.find({_id:{$in:[1,2]}},{sku:1,price_vnd:1,stock_qty:1}).sort({_id:1}).toArray());
 print('ORDERS:');printjson(d.orders.find({_id:{$gte:910000001,$lte:910000004}}).toArray());
 print('ORDER ITEMS:');printjson(d.order_items.find({_id:{$gte:910000001,$lte:910000004}}).toArray());
})();
