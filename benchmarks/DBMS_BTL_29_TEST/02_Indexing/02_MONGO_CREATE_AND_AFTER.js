// IX01 AFTER. If an existing index with the same key exists, planner may choose it.
(() => {
 const c=db.getSiblingDB('dbms_sales_btl').orders;
 const name='idx_demo_orders_customer_date';
 const existing=c.getIndexes().find(x=>x.name===name);
 if(existing && (existing.key.customer_id!==1 || existing.key.ordered_at!==-1))
   throw new Error('Reserved index name occupied with another definition.');
 if(!existing) print('Created:', c.createIndex({customer_id:1,ordered_at:-1},{name}));
 const e=c.find({customer_id:1883,ordered_at:{$gte:ISODate('2024-01-01T00:00:00Z')}})
   .sort({ordered_at:-1}).limit(20).explain('executionStats');
 printjson({phase:'AFTER',ms:e.executionStats.executionTimeMillis,
   returned:e.executionStats.nReturned,docsExamined:e.executionStats.totalDocsExamined,
   keysExamined:e.executionStats.totalKeysExamined,winningPlan:e.queryPlanner.winningPlan});
})();
