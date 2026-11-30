
(() => {
  const d = db.getSiblingDB("dbms_sales_btl");

  const pipeline = [
    { $match: { _id: { $gte: 1, $lte: 1000 } } },
    {
      $lookup: {
        from: "orders",
        localField: "order_id",
        foreignField: "_id",
        as: "ord"
      }
    },
    { $unwind: "$ord" },
    {
      $group: {
        _id: "$ord.status",
        item_count: { $sum: 1 }
      }
    },
    { $sort: { _id: 1 } },
    {
      $project: {
        _id: 0,
        status: "$_id",
        item_count: 1
      }
    }
  ];

  const ex = d.runCommand({
    explain: {
      aggregate: "order_items",
      pipeline: pipeline,
      cursor: {}
    },
    verbosity: "executionStats"
  });

  print("=== QP05: EXPLAIN (RUT GON) ===");

  if (ex.ok !== 1) {
    printjson(ex);
    return;
  }

  if (Array.isArray(ex.stages)) {
    ex.stages.forEach(function(s) {
      const stageName =
        Object.keys(s).filter(k => k.startsWith("$"))[0]
        || "unknown";

      const summary = { stage: stageName };

      if (s.$lookup) summary.from = s.$lookup.from;
      if (s.indexesUsed !== undefined)
        summary.indexesUsed = s.indexesUsed;
      if (s.totalDocsExamined !== undefined)
        summary.totalDocsExamined = s.totalDocsExamined;
      if (s.totalKeysExamined !== undefined)
        summary.totalKeysExamined = s.totalKeysExamined;
      if (s.executionTimeMillisEstimate !== undefined)
        summary.executionTimeMillisEstimate =
          s.executionTimeMillisEstimate;

      printjson(summary);
    });
  } else {
    print("Explain stages unavailable");

    if (ex.executionStats) {
      printjson(ex.executionStats);
    } else {
      printjson(ex.queryPlanner || {});
    }
  }

  print("=== QP05: KET QUA ===");
  printjson(d.order_items.aggregate(pipeline).toArray());
})();
