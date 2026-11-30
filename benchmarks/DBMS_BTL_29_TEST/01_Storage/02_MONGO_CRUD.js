// DEMO DS02: INSERT/UPDATE/READ/DELETE on a reserved demo customer.
(() => {
 const d=db.getSiblingDB('dbms_sales_btl'), c=d.customers, id=920000001;
 if (c.findOne({_id:id}) !== null) throw new Error('Reserved customer ID occupied; stop.');
 try {
   c.insertOne({_id:id,full_name:'DEMO BEFORE',email:'demo-manual-storage@example.test',
     phone:'0000000000',city:'HCM',created_at:new Date()});
   print('INSERT:');printjson(c.findOne({_id:id}));
   c.updateOne({_id:id},{$set:{full_name:'DEMO AFTER'}});
   print('UPDATE:');printjson(c.findOne({_id:id}));
 } finally {
   const doc=c.findOne({_id:id});
   if(doc && doc.email==='demo-manual-storage@example.test') c.deleteOne({_id:id});
 }
 print('DELETE, remaining rows:',c.countDocuments({_id:id}));
})();
