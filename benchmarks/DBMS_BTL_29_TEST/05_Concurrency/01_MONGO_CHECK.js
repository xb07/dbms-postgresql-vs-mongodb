// Show AFTER a --keep-test-data concurrency run.
(() => {
 const d=db.getSiblingDB('dbms_sales_btl'),r={$gte:900000001,$lte:900000050};
 const orders=d.orders.find({_id:r}).toArray();
 const items=d.order_items.find({_id:r}).toArray();
 printjson({stock:d.products.findOne({_id:1},{stock_qty:1}),
  created_orders:orders.length,created_items:items.length,
  demo_total_vnd:orders.reduce((s,x)=>s+x.total_vnd,0),
  IDs:orders.map(x=>x._id).sort((a,b)=>a-b)});
})();
