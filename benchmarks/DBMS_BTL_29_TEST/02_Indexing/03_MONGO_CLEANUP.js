(() => {
 const c=db.getSiblingDB('dbms_sales_btl').orders;
 const x=c.getIndexes().find(i=>i.name==='idx_demo_orders_customer_date');
 if(x){
   if(x.key.customer_id!==1 || x.key.ordered_at!==-1) throw new Error('Index definition does not match demo; abort.');
   print('Dropped:',c.dropIndex('idx_demo_orders_customer_date'));
 } else print('Index not present.');
 printjson(c.getIndexes());
})();
