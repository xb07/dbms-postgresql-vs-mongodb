// QP01 MongoDB, mirrors the SQL query in this folder.
// For QP03 on tier 50000, this can take tens of seconds.
(() => {
 const d=db.getSiblingDB('dbms_sales_btl');
 const pipeline=[
 {$match:{customer_id:1883}},
 {$sort:{ordered_at:-1,_id:-1}},
 {$project:{_id:0,order_id:'$_id',time:{$dateToString:{format:'%Y-%m-%dT%H:%M:%S',date:'$ordered_at',timezone:'UTC'}},status:1,total_vnd:1}}
];
 const t=Date.now();
 const rows=d.orders.aggregate(pipeline,{allowDiskUse:true}).toArray();
 print('QP01:',rows.length,'rows; client wall-time ms:',Date.now()-t);
 printjson(rows);
})();
