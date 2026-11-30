// CC04: Paste entire block into the >_ MongoDB Shell inside Compass.
// Uses TWO independent sessions/transactions on the same MongoDB replica set.
// T1 writes product _id:1 without committing. T2 tries to write the same document.
// Both transactions are aborted during cleanup; original data remains unchanged.
(() => {
  const dbName = 'dbms_sales_btl';
  const base = db.getSiblingDB(dbName);
  const before = base.products.findOne({_id:1});
  if (!before || before.stock_qty !== 10) {
    throw new Error('CC04 requires products._id=1 with stock_qty=10. Reset TR/CC first.');
  }
  const mongo = db.getMongo();
  const t1 = mongo.startSession({causalConsistency:false});
  const t2 = mongo.startSession({causalConsistency:false});
  let errorT2 = null;
  let firstWriteOK = false;
  try {
    t1.startTransaction({readConcern:{level:'snapshot'}});
    t2.startTransaction({readConcern:{level:'snapshot'}});
    const c1 = t1.getDatabase(dbName).products;
    const c2 = t2.getDatabase(dbName).products;
    const a = c1.updateOne({_id:1,stock_qty:{$gte:1}}, {$inc:{stock_qty:-1}});
    if (a.modifiedCount !== 1) throw new Error('T1 update did not modify exactly one document');
    firstWriteOK = true;
    print('T1: w1(X) completed inside UNCOMMITTED transaction (stock 10 -> 9 in T1).');
    print('T2: trying w2(X) on SAME document while T1 is active...');
    try {
      const b = c2.updateOne({_id:1,stock_qty:{$gte:1}}, {$inc:{stock_qty:-1}});
      print('UNEXPECTED: T2 update returned without a conflict:', tojson(b));
    } catch (e) {
      errorT2 = e;
      print('T2 was rejected/aborted:', e.code, e.codeName || '', e.message);
      print('Error labels:', tojson(e.errorLabels || []));
    }
  } finally {
    // Some versions auto-abort T2 after WriteConflict, so abort may say NoSuchTransaction.
    for (const [name,session] of [['T2',t2],['T1',t1]]) {
      try { session.abortTransaction(); print(name + ': abortTransaction issued'); }
      catch (e) { print(name + ': abort cleanup:', e.codeName || '', e.message); }
      try { session.endSession(); }
      catch (e) { print(name + ': endSession cleanup:', e.message); }
    }
  }
  const after = base.products.findOne({_id:1});
  const recognizedConflict = !!errorT2 && (errorT2.code === 112 || errorT2.code === 24 ||
    /WriteConflict|LockTimeout/i.test(errorT2.codeName || ''));
  printjson({beforeStock:before.stock_qty, afterStock:after && after.stock_qty,
    firstWriteOK:firstWriteOK,
    t2ErrorCode:errorT2 && errorT2.code,
    t2ErrorName:errorT2 && errorT2.codeName,
    conflictObserved:recognizedConflict,
    unchanged:!!after && after.stock_qty===before.stock_qty});
  if (!after || after.stock_qty !== before.stock_qty) {
    throw new Error('Stock changed unexpectedly. STOP and investigate before continuing.');
  }
  if (!recognizedConflict) {
    throw new Error('No recognized WriteConflict/LockTimeout was observed; do not claim CC04 PASS. Inspect sessions/server.');
  }
  print('CC04: write conflict observed; both transactions cleaned up; data unchanged.');
})();
