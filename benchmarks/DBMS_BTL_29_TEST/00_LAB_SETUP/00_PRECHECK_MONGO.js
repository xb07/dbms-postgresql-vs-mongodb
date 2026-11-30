// READ ONLY: mongosh --file .\00_PRECHECK_MONGO.js
(() => {
 const d=db.getSiblingDB('dbms_sales_btl'), hello=d.getSiblingDB('admin').runCommand({hello:1});
 if(hello.setName!=='rs0'||!hello.isWritablePrimary)throw new Error('Replica set rs0 PRIMARY required');
 const names=['categories','customers','products','orders','order_items','stock_movements'];
 print('Replica set:',hello.setName,'Writable PRIMARY:',hello.isWritablePrimary);
 print('Counts:',JSON.stringify(names.map(n=>({name:n,count:d[n].countDocuments({})}))));
 print('Products 1,2:');printjson(d.products.find({_id:{$in:[1,2]}},{sku:1,stock_qty:1,price_vnd:1}).sort({_id:1}).toArray());
 print('TR reserved existing:',d.orders.countDocuments({_id:{$gte:910000001,$lte:910000004}}));
 print('CC reserved existing:',d.orders.countDocuments({_id:{$gte:900000001,$lte:900000050}}));
 print('Index orders:');printjson(d.orders.getIndexes());
})();
