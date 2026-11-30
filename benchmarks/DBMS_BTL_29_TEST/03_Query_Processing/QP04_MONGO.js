// QP04 MongoDB, mirrors the SQL query in this folder.
// For QP03 on tier 50000, this can take tens of seconds.
(() => {
 const d=db.getSiblingDB('dbms_sales_btl');
 const pipeline=[
 {$match:{status:'COMPLETED'}},
 {$group:{_id:'$customer_id',total_spent_vnd:{$sum:'$total_vnd'},order_count:{$sum:1}}},
 {$sort:{total_spent_vnd:-1,_id:1}},{$limit:10},
 {$lookup:{from:'customers',localField:'_id',foreignField:'_id',as:'cust'}},
 {$unwind:'$cust'},
 {$project:{_id:0,customer_id:'$_id',full_name:'$cust.full_name',city:'$cust.city',total_spent_vnd:1,order_count:1}}
];
 const t=Date.now();
 const rows=d.orders.aggregate(pipeline,{allowDiskUse:true}).toArray();
 print('QP04:',rows.length,'rows; client wall-time ms:',Date.now()-t);
 printjson(rows);
})();
