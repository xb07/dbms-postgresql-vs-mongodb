// IX01 BEFORE. Ensure other index on customer_id/ordered_at is absent.
(() => {
 const c=db.getSiblingDB('dbms_sales_btl').orders;
 print('Existing indexes:');printjson(c.getIndexes());
 const q=c.find({customer_id:1883,ordered_at:{$gte:ISODate('2024-01-01T00:00:00Z')}})
  .sort({ordered_at:-1}).limit(20);
 const e=q.explain('executionStats');
 printjson({phase:'BEFORE',ms:e.executionStats.executionTimeMillis,
   returned:e.executionStats.nReturned,docsExamined:e.executionStats.totalDocsExamined,
   keysExamined:e.executionStats.totalKeysExamined,winningPlan:e.queryPlanner.winningPlan});
})();
