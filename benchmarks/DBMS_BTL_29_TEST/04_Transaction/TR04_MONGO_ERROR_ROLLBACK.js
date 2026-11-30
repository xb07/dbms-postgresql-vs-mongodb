// TR04 MongoDB: duplicate _id error in transaction, explicitly abort.
function demoSafeAbort(s) {
 try { s.abortTransaction(); } catch(e) {
  if (e.code !== 251 && !/No transaction started|Cannot call abortTransaction|not active/i.test(e.message || '')) throw e;
 }
}
(() => {
 const d=db.getSiblingDB('dbms_sales_btl'),id=910000004;
 if(d.products.findOne({_id:1}).stock_qty!==10) throw new Error('Requires stock10');
 if(d.orders.findOne({_id:id})||d.order_items.findOne({_id:id})) throw new Error('Reserved ID occupied');
 const session=db.getMongo().startSession(),sdb=session.getDatabase('dbms_sales_btl');
 let expected=false;
 try {
  session.startTransaction();
  if(sdb.products.updateOne({_id:1,stock_qty:{$gte:1}},{$inc:{stock_qty:-1}}).modifiedCount!==1)throw new Error('Unexpected stock');
  const order={_id:id,customer_id:1,ordered_at:new Date(),status:'COMPLETED',total_vnd:100000};
  sdb.orders.insertOne(order);
  sdb.order_items.insertOne({_id:id,order_id:id,product_id:1,quantity:1,unit_price_vnd:100000,line_total_vnd:100000});
  try {sdb.orders.insertOne(order);} catch(e){
   if(e.code===11000){expected=true;print('Expected duplicate key error 11000:',e.message);} else throw e;
  }
  if(!expected)throw new Error('Expected duplicate key error missing');
  demoSafeAbort(session);
 }catch(e){try{demoSafeAbort(session);}catch(_){}throw e;}
 finally{session.endSession();}
 print('After abort: stock',d.products.findOne({_id:1},{stock_qty:1}),
       'orders',d.orders.countDocuments({_id:id}),
       'items',d.order_items.countDocuments({_id:id}));
 if(d.products.findOne({_id:1}).stock_qty!==10||d.orders.countDocuments({_id:id})!==0||d.order_items.countDocuments({_id:id})!==0)
   throw new Error('TR04 rollback did not restore expected state');
})();
