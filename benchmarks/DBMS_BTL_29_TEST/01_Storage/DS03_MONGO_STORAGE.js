(() => {const d=db.getSiblingDB('dbms_sales_btl');
 for(const name of ['categories','customers','products','orders','order_items','stock_movements']){
  const s=d.runCommand({collStats:name});
  if(!s.ok) throw new Error(tojson(s));
  printjson({name,logical_documents:s.count,logical_size_bytes:s.size,
   allocated_storage_bytes:s.storageSize,index_bytes:s.totalIndexSize,
   note:'Mongo metrics are not page-count equivalent to PostgreSQL'});
 }
})();
