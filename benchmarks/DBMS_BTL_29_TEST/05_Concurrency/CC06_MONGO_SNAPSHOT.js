// Compare new outside reads to stable snapshot inside transaction.
// MongoDB snapshot != exact API naming of PostgreSQL READ COMMITTED/REPEATABLE READ.
(() => {const m=db.getMongo(),d=db.getSiblingDB('dbms_sales_btl');
 if(d.btl_lab_items.findOne({_id:'A'}).qty!==100) throw new Error('Reset lab A=100 first');
 const s=m.startSession({causalConsistency:false});
 try {s.startTransaction({readConcern:{level:'snapshot'}});
 const sc=s.getDatabase('dbms_sales_btl').btl_lab_items;
 const first=sc.findOne({_id:'A'}).qty;
 const changed=d.btl_lab_items.updateOne({_id:'A'},{$inc:{qty:1}});
 const second=sc.findOne({_id:'A'}).qty;
 const fresh=d.btl_lab_items.findOne({_id:'A'}).qty;
 printjson({insideSnapshotFirst:first,insideSnapshotSecond:second,outsideAfterCommit:fresh});
 if(first!==100||second!==100||fresh!==101||changed.modifiedCount!==1) throw new Error('Unexpected visibility');
 } finally {try{s.abortTransaction()}catch(e){} s.endSession();
 // Safe demo reset, only after abort + outside committed update.
 d.btl_lab_items.updateOne({_id:'A'},{$set:{qty:100}});}
})();
