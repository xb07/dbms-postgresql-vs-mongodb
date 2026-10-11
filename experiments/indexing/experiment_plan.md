# Indexing experimental plan — PostgreSQL vs MongoDB

Owner: Lead | Related issue: #1 | Phase 1 design deadline: D8 | Status: **DRAFT**
Prerequisites: M2 schema and fixed-seed generator; M3 confirms equivalent query predicate semantics.

## Research question

For the chosen E-commerce Product/Inventory workload, how do indexes change query access patterns, observed end-to-end latency and index storage cost in PostgreSQL versus MongoDB?

**No results or winning DBMS are asserted here.** Results must be measured on the group's actual data and environment.

## Proposed shared product attributes

Candidate logical fields: `product_id`, `category_id`, `price`, `stock`, `created_at`.
These are business-level attributes, **not final table/collection schema**; M2 will finalize names, field types, indexes added by constraints, and embedding/reference choices.

Use equivalent data values, predicates, result sets and sort order across systems. Match collation, null handling and pagination where applicable.

## E1 — Baseline versus single-field secondary index

- Question: Find products in a selected `category_id`.
- Baseline: **without an application-created secondary index on the tested predicate**, inspect existing implicit/constraint indexes.
- Indexed: PostgreSQL B-tree index on `category_id`; MongoDB ascending index on `category_id`.
- Validate identical returned product identifiers and selected count.
- Compare median/p95 latency, scan method, examined rows/keys/docs, and index footprint where measurable.
- Avoid choosing an almost-universal category: test selectivity such as low/high frequency categories.

Illustrative commands (replace actual schema names; **not copy-paste executable before M2 schema approval**):

```sql
-- PostgreSQL illustration
CREATE INDEX idx_product_category ON product(category_id);
EXPLAIN (ANALYZE, BUFFERS, FORMAT JSON)
SELECT product_id, category_id, price
FROM product WHERE category_id = 4 ORDER BY product_id;
```

```javascript
// MongoDB shell illustration
db.products.createIndex({ category_id: 1 }, { name: "idx_product_category" });
db.products.find(
  { category_id: 4 },
  { _id: 0, product_id: 1, category_id: 1, price: 1 }
).sort({ product_id: 1 }).explain("executionStats");
```

## E2 — Composite index with filtering and range

- Question: Find products in category X with `price BETWEEN a AND b`, ordered by price/product key.
- Baseline: no matching composite index; account for any existing single-field index from E1.
- Indexed: PostgreSQL B-tree `(category_id, price)` versus MongoDB compound `{category_id: 1, price: 1}`.
- Evaluate whether index order and query filter/sort coverage affect plan.
- Note: MongoDB compound index key ordering/ESR guidance and PostgreSQL multicolumn rules are not identical; describe observed plans rather than claiming equal implementation.

Illustrations:

```sql
CREATE INDEX idx_product_category_price ON product(category_id, price);
EXPLAIN (ANALYZE, BUFFERS, FORMAT JSON)
SELECT product_id, category_id, price FROM product
WHERE category_id = 4 AND price BETWEEN 100000 AND 500000
ORDER BY price, product_id;
```

```javascript
db.products.createIndex(
  { category_id: 1, price: 1 },
  { name: "idx_product_category_price" }
);
db.products.find(
  { category_id: 4, price: { $gte: 100000, $lte: 500000 } },
  { _id: 0, product_id: 1, category_id: 1, price: 1 }
).sort({ price: 1, product_id: 1 }).explain("executionStats");
```

Note: ordering by `product_id` is deliberately included for deterministic output, but the illustrative two-field index is **not guaranteed to satisfy the entire sort**. Record any extra sort stages. Review field units/types and MongoDB projection after M2 schema lock.

## E3 — Index key order / selectivity sensitivity

- Compare index `(category_id, price)` with `(price, category_id)` on the E2 workload on each DBMS.
- Test category-only, price-range-only and combined filter with varying selectivity.
- Drop the alternative index between controlled configurations; do not allow both composite indexes to silently coexist during plan comparison unless it is a separately defined scenario.
- Record planner choices and effects; **no expected winner is assumed**.

## Mandatory controls for all three

1. Confirm dataset, normalized query output and chosen parameters are identical.
2. Record default and constraint-generated indexes before each experiment.
3. Use M2 seed/reset; avoid changing dataset mid-series.
4. Use same reference machine; note Docker limits and background containers.
5. Follow `docs/benchmark_protocol.md` for warm-up, repetitions, raw CSV, diagnostic plans.
6. Don't take execution times from `EXPLAIN` on one DB and end-to-end client latency on the other as if equivalent.
7. Drop only indexes created for the experiment; never remove required PK/unique indexes.
8. Include failures, noise, timeouts, caveats and examples where index is not beneficial.

## D8 deliverable criteria

- [ ] Logical fields and predicate semantics reviewed with M2 and M3.
- [ ] E1/E2/E3 workload specification completed.
- [ ] Index DDL and MongoDB `createIndex` drafted against final model.
- [ ] Reproducible sample dataset/query parameters specified.
- [ ] Measurement CSV schema, plan capture commands and reset protocol agreed.
- [ ] One small exploratory explain demo possible **if infrastructure is ready**; full measured analysis remains in Phase 2.

## Useful official sources

- https://www.postgresql.org/docs/current/indexes.html
- https://www.postgresql.org/docs/current/indexes-multicolumn.html
- https://www.postgresql.org/docs/current/using-explain.html
- https://www.mongodb.com/docs/manual/indexes/
- https://www.mongodb.com/docs/manual/core/indexes/index-types/index-compound/
- https://www.mongodb.com/docs/manual/reference/explain-results/
