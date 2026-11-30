(() => {const d=db.getSiblingDB('dbms_sales_btl'),m=db.getMongo(),s=m.startSession();
 const before=d.btl_lab_items.findOne({_id:'A'}).qty;
 if(before!==100)throw new Error('Reset lab A=100 first');
 try{s.startTransaction({readConcern:{level:'snapshot'}});
 const sc=s.getDatabase('dbms_sales_btl').btl_lab_items;
 sc.updateOne({_id:'A'},{$inc:{qty:7}});
 const own=sc.findOne({_id:'A'}).qty;
 const other=d.btl_lab_items.findOne({_id:'A'}).qty;
 printjson({insideUncommittedSession:own,outsideSessionBeforeCommit:other,expected:{inside:107,outside:100}});
 if(own!==107 || other!==100)throw new Error('Unexpected visibility');
 } finally {try{s.abortTransaction()}catch(e){print(e.message)}s.endSession()}
 if(d.btl_lab_items.findOne({_id:'A'}).qty!==100)throw new Error('After abort !=100');
 print('TR06 Mongo visibility + ABORT PASS on current DB');
})();
