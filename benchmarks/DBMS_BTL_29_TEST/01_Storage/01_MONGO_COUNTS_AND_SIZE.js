// DEMO 01 - Compass shell >_ : copy/paste script
// Read-only. MongoDB sizes from collStats after checkpoint; do not use stale 4096.
(() => {
  const d = db.getSiblingDB('dbms_sales_btl');
  const names = ['categories','customers','products','orders','order_items','stock_movements'];
  print('MongoDB version:', d.version());
  const rows = names.map(name => {
    const s=d.runCommand({collStats:name,scale:1});
    if (s.ok !== 1) throw new Error('collStats failed: '+name+': '+tojson(s));
    return {name, count:s.count, logical_size_bytes:s.size,
      storage_bytes:s.storageSize, index_bytes:s.totalIndexSize,
      total_bytes:s.storageSize+s.totalIndexSize,
      total_mib:Math.round((s.storageSize+s.totalIndexSize)/1048576*1000)/1000};
  });
  printjson(rows);
  print('TOTAL_6_COLLECTIONS');
  printjson(rows.reduce((a,r)=>({count:a.count+r.count,logical_size_bytes:a.logical_size_bytes+r.logical_size_bytes,storage_bytes:a.storage_bytes+r.storage_bytes,index_bytes:a.index_bytes+r.index_bytes,total_bytes:a.total_bytes+r.total_bytes}),{count:0,logical_size_bytes:0,storage_bytes:0,index_bytes:0,total_bytes:0}));
  print('NOTE: Mongo sizes are engine/compression dependent, and index sets differ from PostgreSQL.');
  if(rows.some(r=>r.count>1000 && r.storage_bytes<=4096)) print('WARNING: suspicious storageSize; recheck after checkpoint.');
})();
