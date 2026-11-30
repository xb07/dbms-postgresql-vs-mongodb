(() => {const name='dbms_sales_btl',m=db.getMongo(),s=m.startSession();
 const c=s.getDatabase(name).btl_lab_tx_events;
 try {s.startTransaction();
 c.replaceOne({_id:'BTL_TR05'},{_id:'BTL_TR05',note:'committed example'},{upsert:true});
 s.commitTransaction();print('Committed.');
 } catch(e){try{s.abortTransaction()}catch(_){} throw e}
 finally{s.endSession()}
 // Fresh independent session verifies visibility after COMMIT.
 const verify=m.startSession();
 try{printjson({fromNewSession:verify.getDatabase(name).btl_lab_tx_events.findOne({_id:'BTL_TR05'})})}
 finally{verify.endSession()}
})();
