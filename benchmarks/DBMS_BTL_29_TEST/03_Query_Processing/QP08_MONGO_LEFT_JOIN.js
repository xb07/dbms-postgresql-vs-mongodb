(() => {const d=db.getSiblingDB('dbms_sales_btl');
 const p=[{$match:{$or:[{_id:{$gte:1,$lte:25}},{_id:920000008}]}},
 {$lookup:{from:'orders',localField:'_id',foreignField:'customer_id',as:'orders'}},
 {$project:{_id:0,customer_id:'$_id',full_name:1,orders_total:{$size:'$orders'}}},
 {$sort:{customer_id:1}}];
 const rows=d.customers.aggregate(p).toArray();
 printjson(rows);
 if(!rows.some(x=>x.customer_id===920000008 && x.orders_total===0))
   throw new Error('QP08: no-order demo customer missing or has orders');
})();
