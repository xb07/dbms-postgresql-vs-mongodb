(() => {const c=db.getSiblingDB('dbms_sales_btl').orders;
 for(const name of ['idx_lab_orders_customer_single','idx_lab_orders_customer_compound'])
  if(c.getIndexes().some(x=>x.name===name)) {c.dropIndex(name);print('Dropped demo-only index '+name)}
})();
