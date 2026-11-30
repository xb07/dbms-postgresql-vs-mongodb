// QP02 MongoDB, mirrors the SQL query in this folder.
// For QP03 on tier 50000, this can take tens of seconds.
(() => {
 const d=db.getSiblingDB('dbms_sales_btl');
 const pipeline=[
 {$match:{status:'COMPLETED'}},
 {$group:{_id:{$dateToString:{format:'%Y-%m',date:'$ordered_at',timezone:'UTC'}},order_count:{$sum:1},revenue_vnd:{$sum:'$total_vnd'}}},
 {$sort:{_id:1}},
 {$project:{_id:0,month:'$_id',order_count:1,revenue_vnd:1}}
];
 const t=Date.now();
 const rows=d.orders.aggregate(pipeline,{allowDiskUse:true}).toArray();
 print('QP02:',rows.length,'rows; client wall-time ms:',Date.now()-t);
 printjson(rows);
})();
