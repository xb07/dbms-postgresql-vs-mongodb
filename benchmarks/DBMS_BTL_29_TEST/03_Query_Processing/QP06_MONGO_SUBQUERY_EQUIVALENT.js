(() => {const d=db.getSiblingDB('dbms_sales_btl');
 // Equivalent RESULT to SQL correlated group/subquery using aggregation + lookup.
 const p=[{$match:{status:'COMPLETED'}},{$group:{_id:'$customer_id',n:{$sum:1}}},
 {$match:{n:{$gte:2}}},{$lookup:{from:'customers',localField:'_id',foreignField:'_id',as:'c'}},
 {$unwind:'$c'},{$project:{_id:0,customer_id:'$_id',full_name:'$c.full_name'}},
 {$sort:{customer_id:1}},{$limit:10}];
 printjson(d.orders.aggregate(p,{allowDiskUse:true}).toArray());
})();
