(() => {const d=db.getSiblingDB('dbms_sales_btl');
 const c=d.customers.findOne({_id:920000008});
 if(c && c.email!=='btl-qp08-no-order@example.test') throw new Error('Reserved ID is not ours');
 if(d.orders.countDocuments({customer_id:920000008})>0) throw new Error('QP08 demo customer has orders; stop');
 if(c) d.customers.deleteOne({_id:920000008,email:'btl-qp08-no-order@example.test'});
 printjson({remaining:d.customers.countDocuments({_id:920000008})});
})();
