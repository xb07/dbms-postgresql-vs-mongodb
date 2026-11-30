(() => {const d=db.getSiblingDB('dbms_sales_btl');
 // Dataset's MongoDB references are application-level; lab has no validator enforcing FK.
 d.btl_lab_refs.deleteOne({_id:'BTL_DS04_ORPHAN'});
 d.btl_lab_refs.insertOne({_id:'BTL_DS04_ORPHAN',customer_id:-999});
 printjson({orphanAccepted:d.btl_lab_refs.countDocuments({_id:'BTL_DS04_ORPHAN'}),
  note:'No FK constraint on THIS LAB collection; Mongo validators/application logic could prevent it.'});
 d.btl_lab_documents.replaceOne({_id:'BTL_DS04_1'},
  {_id:'BTL_DS04_1',category:'demo',size:'M'},{upsert:true});
 d.btl_lab_documents.replaceOne({_id:'BTL_DS04_2'},
  {_id:'BTL_DS04_2',category:'demo',color:'blue',options:[1,2]},{upsert:true});
 printjson(d.btl_lab_documents.find({_id:/^BTL_DS04_/}).sort({_id:1}).toArray());
 d.btl_lab_refs.deleteOne({_id:'BTL_DS04_ORPHAN'});
 d.btl_lab_documents.deleteMany({_id:/^BTL_DS04_/});
})();
