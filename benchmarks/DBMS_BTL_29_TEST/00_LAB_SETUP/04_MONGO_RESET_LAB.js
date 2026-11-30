(() => {const d=db.getSiblingDB('dbms_sales_btl');
 for(const x of ['A','B']) d.btl_lab_items.updateOne({_id:x},{$set:{qty:100}});
 for(const x of ['refs','documents','tx_events']) d['btl_lab_'+x].deleteMany({_id:/^BTL_/});
 d.btl_lab_recovery.replaceOne({_id:'BTL_RC01'},{_id:'BTL_RC01',value_text:'BACKUP_BASELINE'},{upsert:true});
 printjson(d.btl_lab_items.find().sort({_id:1}).toArray());
})();
