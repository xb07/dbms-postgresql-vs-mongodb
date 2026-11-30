(() => {const d=db.getSiblingDB('dbms_sales_btl');
 printjson({db:d.getName(),primary:d.hello().isWritablePrimary,
  collections:['btl_lab_items','btl_lab_refs','btl_lab_documents','btl_lab_tx_events','btl_lab_recovery'].map(x=>({name:x,n:d.getCollection(x).countDocuments({})}))});
})();
