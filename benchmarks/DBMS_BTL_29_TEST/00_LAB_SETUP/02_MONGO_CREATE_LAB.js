// Paste all into Compass embedded mongosh, connected to dbms_sales_btl. Once or reset.
// This touches only collection names beginning btl_lab_, NOT original six collections.
(() => {
 const d=db.getSiblingDB('dbms_sales_btl');
 d.btl_lab_items.replaceOne({_id:'A'},{_id:'A',qty:100,label:'Hang thu nghiem A'},{upsert:true});
 d.btl_lab_items.replaceOne({_id:'B'},{_id:'B',qty:100,label:'Hang thu nghiem B'},{upsert:true});
 d.btl_lab_refs.deleteMany({_id:/^BTL_/});
 d.btl_lab_documents.deleteMany({_id:/^BTL_/});
 d.btl_lab_tx_events.deleteMany({_id:/^BTL_/});
 d.btl_lab_recovery.replaceOne({_id:'BTL_RC01'},{_id:'BTL_RC01',value_text:'BACKUP_BASELINE'},{upsert:true});
 printjson(d.btl_lab_items.find().sort({_id:1}).toArray());
})();
