(() => {const c=db.getSiblingDB('dbms_sales_btl').orders,name='idx_lab_orders_customer_hash';
 if(c.getIndexes().some(x=>x.name===name)){c.dropIndex(name);print('Dropped '+name)}
})();
