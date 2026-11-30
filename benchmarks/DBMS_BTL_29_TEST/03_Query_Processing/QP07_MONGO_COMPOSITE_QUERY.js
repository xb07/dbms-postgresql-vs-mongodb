(() => {const d=db.getSiblingDB('dbms_sales_btl');
 printjson(d.orders.find({status:'COMPLETED',$or:[{total_vnd:{$gte:10000000}},{customer_id:1883}]},
 {_id:1,customer_id:1,status:1,total_vnd:1}).sort({_id:1}).limit(20).toArray());
})();
