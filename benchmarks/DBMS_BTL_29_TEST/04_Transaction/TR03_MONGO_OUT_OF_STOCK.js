// TR03 MongoDB: product2 is out of stock, no order is created.
function demoSafeAbort(s) {
 try { s.abortTransaction(); } catch(e) {
  if (e.code !== 251 && !/No transaction started|Cannot call abortTransaction|not active/i.test(e.message || '')) throw e;
 }
}
(() => {
 const d=db.getSiblingDB('dbms_sales_btl');
 if(d.products.findOne({_id:2}).stock_qty!==0)throw new Error('Product2 must be out of stock');
 const session=db.getMongo().startSession(),sdb=session.getDatabase('dbms_sales_btl');
 try {
  session.startTransaction();
  const r=sdb.products.updateOne({_id:2,stock_qty:{$gte:1}},{$inc:{stock_qty:-1}});
  print('Stock conditional UPDATE matched:',r.matchedCount,'modified:',r.modifiedCount);
  if(r.modifiedCount!==0) throw new Error('Unexpected stock reduction');
  session.abortTransaction();
 } catch(e){demoSafeAbort(session);throw e;}
 finally {session.endSession();}
 print('After: product2 stock:',d.products.findOne({_id:2},{stock_qty:1}));
 print('Reserved order:',d.orders.countDocuments({_id:910000003}));
})();
