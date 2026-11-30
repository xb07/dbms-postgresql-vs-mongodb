(() => {const d=db.getSiblingDB('dbms_sales_btl');
 if(d.customers.findOne({_id:920000008})) throw new Error('QP08 reserved id exists; do not overwrite');
 d.customers.insertOne({_id:920000008,full_name:'BTL QP08 NO ORDER',email:'btl-qp08-no-order@example.test',phone:'0000000000',city:'HCM',created_at:new Date('2024-01-01T00:00:00Z')});
 printjson(d.customers.findOne({_id:920000008}));
})();
