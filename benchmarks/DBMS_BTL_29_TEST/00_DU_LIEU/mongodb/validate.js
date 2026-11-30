// KIEM TRA BO DU LIEU 50K TREN MONGODB - KHONG TAO INDEX, KHONG THAY DOI DU LIEU.
// Copy vao Compass >_ shell. Tranh lookup tu 50k orders sang 150k order_items
// khi chua co index order_items.order_id (de bi cham rat nhieu).
(() => {
  const d=db.getSiblingDB('dbms_sales_btl');
  const expected={categories:20,customers:5000,products:1000,orders:50000,order_items:150000,stock_movements:30000};
  for(const n of Object.keys(expected)){
    const count=d.getCollection(n).countDocuments({});
    print(`${n} = ${count} (expected ${expected[n]})`);
    if(count!==expected[n]) throw new Error(`Sai so luong collection ${n}`);
  }
  // Group 150k order_items thanh 50k groups, lookup orders theo _id duoc index mac dinh.
  const badOrders=d.order_items.aggregate([
    {$group:{_id:'$order_id',subtotal:{$sum:'$line_total_vnd'}}},
    {$lookup:{from:'orders',localField:'_id',foreignField:'_id',as:'o'}},
    {$unwind:{path:'$o',preserveNullAndEmptyArrays:true}},
    {$match:{$or:[{'o._id':{$exists:false}},{$expr:{$ne:['$subtotal','$o.total_vnd']}}]}},
    {$count:'n'}
  ],{allowDiskUse:true}).toArray();
  const incorrect_order_totals=badOrders.length?badOrders[0].n:0;
  const wrongLines=d.order_items.aggregate([
    {$match:{$expr:{$ne:['$line_total_vnd',{$multiply:['$quantity','$unit_price_vnd']}]}}},
    {$count:'n'}
  ]).toArray();
  const incorrect_line_totals=wrongLines.length?wrongLines[0].n:0;
  const products=d.products.find({_id:{$in:[1,2]}},{_id:1,sku:1,stock_qty:1,price_vnd:1}).sort({_id:1}).toArray();
  printjson({incorrect_order_totals,incorrect_line_totals,test_products:products});
  if(incorrect_order_totals || incorrect_line_totals) throw new Error('Sai bat bien du lieu goc');
  if(products.length!==2 || products[0].stock_qty!==10 || products[1].stock_qty!==0)
    throw new Error('Stock product1/product2 khong o baseline');
  print('DATASET 50000: VALIDATED');
})();
