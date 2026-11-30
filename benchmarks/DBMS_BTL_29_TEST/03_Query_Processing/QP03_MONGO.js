// QP03 MongoDB, mirrors the SQL query in this folder.
// For QP03 on tier 50000, this can take tens of seconds.
(() => {
 const d=db.getSiblingDB('dbms_sales_btl');
 const pipeline=[
 {$lookup:{from:'orders',localField:'order_id',foreignField:'_id',as:'ord'}},
 {$unwind:'$ord'},
 {$match:{'ord.status':'COMPLETED'}},
 {$group:{_id:'$product_id',units_sold:{$sum:'$quantity'}}},
 {$sort:{units_sold:-1,_id:1}},{$limit:10},
 {$lookup:{from:'products',localField:'_id',foreignField:'_id',as:'prod'}},
 {$unwind:'$prod'},
 {$project:{_id:0,product_id:'$_id',name:'$prod.name',units_sold:1}}
];
 const t=Date.now();
 const rows=d.order_items.aggregate(pipeline,{allowDiskUse:true}).toArray();
 print('QP03:',rows.length,'rows; client wall-time ms:',Date.now()-t);
 printjson(rows);
})();
