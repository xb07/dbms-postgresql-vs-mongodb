// Two independent sessions, opposite order writes to A/B.
// This demonstrates WriteConflict/abort; DO NOT call it MongoDB row-lock deadlock.
(() => {const name='dbms_sales_btl',m=db.getMongo(),d=db.getSiblingDB(name);
 if(d.btl_lab_items.findOne({_id:'A'}).qty!==100||d.btl_lab_items.findOne({_id:'B'}).qty!==100)
  throw new Error('Reset lab A/B=100 first');
 const a=m.startSession({causalConsistency:false}),b=m.startSession({causalConsistency:false});
 let error=null;
 try {
  a.startTransaction({readConcern:{level:'snapshot'}});
  b.startTransaction({readConcern:{level:'snapshot'}});
  const ca=a.getDatabase(name).btl_lab_items,cb=b.getDatabase(name).btl_lab_items;
  ca.updateOne({_id:'A'},{$inc:{qty:1}}); print('T1 wrote A without commit');
  cb.updateOne({_id:'B'},{$inc:{qty:1}}); print('T2 wrote B without commit');
  try {ca.updateOne({_id:'B'},{$inc:{qty:1}}); print('T1 unexpectedly wrote B too');}
  catch(e){error=e;print('Mongo conflict:',e.code,e.codeName||'',e.message);}
  // Avoid hanging indefinitely on second action; Mongo usually aborts on first write conflict.
 } finally {
  for(const s of [a,b]){try{s.abortTransaction()}catch(e){print('Cleanup abort:',e.codeName||'',e.message)}
    try{s.endSession()}catch(_){} }
 }
 printjson({observedError:error&&{code:error.code,name:error.codeName,message:error.message},
  a:d.btl_lab_items.findOne({_id:'A'}).qty,b:d.btl_lab_items.findOne({_id:'B'}).qty});
 if(d.btl_lab_items.findOne({_id:'A'}).qty!==100||d.btl_lab_items.findOne({_id:'B'}).qty!==100)
  throw new Error('LAB changed; stop and inspect');
 const knownConflict=!!error&&(error.code===112||error.codeName==='WriteConflict'|| /WriteConflict|write conflict/i.test(error.message||''));
 if(!knownConflict)throw new Error('No recognized WriteConflict observed; do not claim PASS');
})();
