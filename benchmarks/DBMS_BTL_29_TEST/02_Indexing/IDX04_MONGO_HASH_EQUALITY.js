
(() => {
  // IDX04 - MongoDB: Hash Index (Equality vs Range)
  const dbDemo = db.getSiblingDB("dbms_sales_btl");
  const c = dbDemo.orders;
  const name = "idx_lab_orders_customer_hash";

  // 1. Kiem tra va tao Hash Index neu chua ton tai
  const existing = c.getIndexes().find(x => x.name === name);

  if (!existing) {
    print("Created Hash Index:");
    print(c.createIndex(
      { customer_id: "hashed" },
      { name: name }
    ));
  } else {
    if (existing.key.customer_id !== "hashed") {
      throw new Error(
        "Index name exists but is not a hashed index!"
      );
    }
    print("Hash Index already exists: " + name);
  }

  // 2. Truy van bang (=) - su dung Hash Index
  print("\n=== EQUALITY QUERY ===");

  const equality = c.find({
    customer_id: 1883
  }).hint(name).explain("executionStats");

  printjson({
    query: "customer_id = 1883",
    nReturned: equality.executionStats.nReturned,
    docsExamined: equality.executionStats.totalDocsExamined,
    keysExamined: equality.executionStats.totalKeysExamined,
    winningPlan: equality.queryPlanner.winningPlan
  });

  // 3. Truy van khoang - khong ep dung Hash Index
  print("\n=== RANGE QUERY ===");

  const range = c.find({
    customer_id: {
      $gte: 1883,
      $lte: 1890
    }
  }).explain("executionStats");

  printjson({
    query: "1883 <= customer_id <= 1890",
    nReturned: range.executionStats.nReturned,
    docsExamined: range.executionStats.totalDocsExamined,
    keysExamined: range.executionStats.totalKeysExamined,
    winningPlan: range.queryPlanner.winningPlan
  });

  // 4. Kiem tra so luong ban ghi
  print("\n=== VERIFY ===");

  printjson({
    equalityCount: c.countDocuments({
      customer_id: 1883
    }),
    rangeCount: c.countDocuments({
      customer_id: {
        $gte: 1883,
        $lte: 1890
      }
    })
  });

  print("\nIDX04 DEMO COMPLETED");
})();
