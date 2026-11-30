(() => {const c=db.getSiblingDB('dbms_sales_btl').orders;
 const names=c.getIndexes().map(x=>x.name);
 for(const name of ['idx_lab_orders_customer_single','idx_lab_orders_customer_compound'])
  if(names.includes(name)) throw new Error('Index exists '+name+'; inspect before cleanup');
 c.createIndex({customer_id:1},{name:'idx_lab_orders_customer_single'});
 c.createIndex({customer_id:1,ordered_at:-1},{name:'idx_lab_orders_customer_compound'});
 const filter={customer_id:1883,ordered_at:{$gte:new Date('2024-01-01T00:00:00Z')}};
 for(const name of ['idx_lab_orders_customer_single','idx_lab_orders_customer_compound']){
  const x=c.find(filter).sort({ordered_at:-1}).limit(20).hint(name).explain('executionStats');
  printjson({indexHint:name,nReturned:x.executionStats.nReturned,
   totalDocsExamined:x.executionStats.totalDocsExamined,
   totalKeysExamined:x.executionStats.totalKeysExamined,
   executionTimeMillis:x.executionStats.executionTimeMillis,
   winningPlan:x.queryPlanner.winningPlan});
 }
 print('Results from both index hints must be logically identical.');
})();
