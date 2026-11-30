// Cleanup only transaction reserved IDs; do not touch concurrency test IDs.
(() => {
 const d=db.getSiblingDB('dbms_sales_btl'),lo=910000001,hi=910000004;
 const rng={_id:{$gte:lo,$lte:hi}};
 for(const o of d.orders.find(rng)){
  if(o.customer_id!==1||o.status!=='COMPLETED'||o.total_vnd!==100000) throw new Error('Unexpected order; refuse cleanup');
 }
 for(const i of d.order_items.find(rng)){
  if(i.product_id!==1||i.quantity!==1||i.unit_price_vnd!==100000||i.line_total_vnd!==100000||i.order_id!==i._id)
    throw new Error('Unexpected order item; refuse cleanup');
 }
 if(d.order_items.countDocuments({order_id:{$gte:lo,$lte:hi},$or:[{_id:{$lt:lo}},{_id:{$gt:hi}}]})>0)
   throw new Error('Unexpected other child record');
 const p=d.products.findOne({_id:1}),p2=d.products.findOne({_id:2});
 if(!p||p.sku!=='SKU000001'||p.price_vnd!==100000||!p2||p2.sku!=='SKU000002') throw new Error('Unexpected product IDs');
 d.order_items.deleteMany(rng);
 d.orders.deleteMany(rng);
 d.products.updateOne({_id:1},{$set:{stock_qty:10}});
 d.products.updateOne({_id:2},{$set:{stock_qty:0}});
 print('Transaction demo cleaned; stock1=10, stock2=0');
})();
