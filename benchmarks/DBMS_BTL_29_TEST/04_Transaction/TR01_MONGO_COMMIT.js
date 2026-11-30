// TR01 MongoDB: commit 3 related writes atomically.
function demoSafeAbort(s) {
 try { s.abortTransaction(); } catch(e) {
  if (e.code !== 251 && !/No transaction started|Cannot call abortTransaction|not active/i.test(e.message || '')) throw e;
 }
}
(() => {
 const d=db.getSiblingDB('dbms_sales_btl'), client=db.getMongo(),id=910000001;
 const p=d.products.findOne({_id:1});
 if(!p||p.stock_qty!==10||p.price_vnd!==100000) throw new Error('Requires product1 stock10 price100000');
 if(d.orders.findOne({_id:id})||d.order_items.findOne({_id:id})) throw new Error('Reserved ID occupied');
 const session=client.startSession(), sdb=session.getDatabase('dbms_sales_btl');
 try {
  session.startTransaction();
  const x=sdb.products.updateOne({_id:1,stock_qty:{$gte:1}},{$inc:{stock_qty:-1}});
  if(x.modifiedCount!==1) throw new Error('Out of stock');
  sdb.orders.insertOne({_id:id,customer_id:1,ordered_at:new Date(),status:'COMPLETED',total_vnd:100000});
  sdb.order_items.insertOne({_id:id,order_id:id,product_id:1,quantity:1,unit_price_vnd:100000,line_total_vnd:100000});
  session.commitTransaction();
  print('TR01 COMMIT OK');
 } catch(err) { demoSafeAbort(session); throw err; }
 finally {session.endSession();}
 print('Stock:',d.products.findOne({_id:1},{stock_qty:1}));
 print('Order:',d.orders.findOne({_id:id}));
 print('Item:',d.order_items.findOne({_id:id}));
})();
