// Application-layer stale read then $set loses concurrent delta; atomic $inc fixes.
(() => {const d=db.getSiblingDB('dbms_sales_btl'),m=db.getMongo();
 if(d.btl_lab_items.findOne({_id:'A'}).qty!==100)throw new Error('Reset A=100 first');
 const s1=m.startSession(),s2=m.startSession();
 try {
  const c1=s1.getDatabase('dbms_sales_btl').btl_lab_items;
  const c2=s2.getDatabase('dbms_sales_btl').btl_lab_items;
  const stale=c1.findOne({_id:'A'}).qty; // client cache 100
  c2.updateOne({_id:'A'},{$inc:{qty:10}}); // new stock 110
  c1.updateOne({_id:'A'},{$set:{qty:stale-1}}); // overwrites to 99
  const lost=d.btl_lab_items.findOne({_id:'A'}).qty;
  printjson({staleRead:stale,unsafeStaleWrite:lost,expectedLostResult:99});
  d.btl_lab_items.updateOne({_id:'A'},{$set:{qty:100}});
  c2.updateOne({_id:'A'},{$inc:{qty:10}});
  c1.updateOne({_id:'A'},{$inc:{qty:-1}});
  const fixed=d.btl_lab_items.findOne({_id:'A'}).qty;
  printjson({atomicIncrementResult:fixed,expected:109});
  if(lost!==99||fixed!==109)throw new Error('Unexpected lost-update demonstration');
 } finally {s1.endSession();s2.endSession();
  d.btl_lab_items.updateOne({_id:'A'},{$set:{qty:100}});}
})();
