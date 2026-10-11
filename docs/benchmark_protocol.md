# Reproducible DBMS benchmark protocol — DRAFT (Issue #1)

> Owner: Lead. Review with M2–M5 before D8. **No measured result is claimed in this file.** This is an experimental design, not a conclusion.

## 1. Purpose and fairness

Compare PostgreSQL and MongoDB under **the same business question**, matched synthetic records, comparable result size and recorded run conditions. Their physical data layouts, optimizers and instrumentation differ; do not interpret one metric alone as a universal DBMS ranking.

**Two types of observations (must not be mixed):**
1. **End-to-end query latency:** run from the same benchmark client, record elapsed time with monotonic timer (e.g., Node.js `process.hrtime.bigint()`), and state whether response decoding/fetch is included.
2. **DBMS diagnostics:** PostgreSQL `EXPLAIN (ANALYZE, BUFFERS, FORMAT JSON)`; MongoDB `.explain("executionStats")`. Compare access strategies and examined rows/keys/docs **qualitatively**; these diagnostic timings are not directly interchangeable with client-observed latency.

### Execution environment to record

- Git commit SHA, benchmark script version, UTC/local timestamp.
- Docker Desktop/Engine/Compose versions; PostgreSQL/MongoDB **actual versions** (not just tags).
- OS/WSL2, CPU architecture, CPU core count, RAM available; Docker memory/CPU limits and other active containers.
- Data generator seed, record count, field distribution, skew/selectivity, DB names, collation and schema/model versions.
- Index definitions and which are present for each run; PostgreSQL ANALYZE/statistics status; MongoDB index build status.
- Connections, concurrency, batch size, isolation/read/write concern where relevant; warm-up and repetitions.

**Reference machine:** use one designated machine for final comparative numbers. Different machines may be used for development, but final published numbers should be rerun together on this reference environment. If external activity makes the host unstable, postpone measurements and record the deviation.

## 2. Dataset and run plan (to approve with Member 2)

- Fixed-seed synthetic e-commerce records, same customer/product/order semantics, primary/foreign key relationships or equivalent embedded/reference document semantics.
- Product cardinalities **proposal:** 10,000 (small) and 100,000 (medium); 1,000,000 optional *only if the reference machine handles it*. Record sizes, category distribution, stock and price distribution must be documented.
- Seed/reset in a controlled, documented way. Verify row/document counts and checksums or normalized result comparisons.
- Use identical query parameters at each scale, track selected/returned counts, and deliberately test high vs low selectivity.
- Allow planner statistics to update consistently; don't force a PostgreSQL or MongoDB index path in the principal comparison.
- Index comparisons must exclude primary-key/`_id` lookup predicates when measuring baseline "without the tested secondary index"; built-in/constraint indexes cannot simply be assumed absent.

## 3. Recommended measurement sequence (team protocol, adjustable at D5)

1. Select scenario, commit, scale, seed, index configuration; reseed/reset as required and record the setup.
2. Validate **correctness**: result identifiers/counts match across both systems for equivalent business queries.
3. Warm up **5 times**, then measure **20 repetitions** per DB/query/configuration; these counts are a proposed minimum protocol, not a course rule.
4. Keep each database at the same configured concurrency for the comparison; vary run order between DBMSs/configurations to reduce order effects. Don't run both timed workloads simultaneously unless that is the study goal.
5. Record individual sample times (raw CSV), calculate median, p95 and spread; retain errors/timeouts as explicit outcomes, not silently omitted.
6. Capture explain plans separately (diagnostic runs), along with query/parameters/index DDL.
7. Run each scenario at least twice on separate measurement sessions when practical, noting caching/warm-start limitations.
8. Report any limits (different optimizer semantics, storage format, host resource contention, driver differences).

**Avoid:** cherry-picking fastest run, comparing PostgreSQL plan time with MongoDB client latency, comparing MongoDB `executionTimeMillis` against unrelated PostgreSQL measurements, or claiming index always improves performance.

## 4. Standard CSV schema

`run_id,git_sha,dbms,db_version,scenario,dataset_size,seed,index_config,query_params,iteration,warmup,latency_ms,returned_count,status,error_code,started_at`

Additional files per run: `environment.json`, `index_definitions.sql|js`, `plans/postgres/*.json`, `plans/mongodb/*.json`, `results.csv`, `analysis.md`.

## 5. Shared folder convention

```text
experiments/<topic>/
  README.md
  scripts/
  plans/
  results/          # small sanitized CSV samples; large output via shared artifact link
  analysis.md
```

Each README must contain exact commands, prerequisites, expected results, cleanup/reset steps and related Issue number.

## 6. Topic-specific metrics

| Topic | Required correctness checks | Suggested observations |
|---|---|---|
| Storage | Same business facts and data counts; explain embed/reference tradeoffs | DB footprint, document/row sizes, import time (clearly separated) |
| Indexing | Same predicates/result IDs across baseline, single, composite | median/p95, plan/access method, keys/docs/rows scanned, index size |
| Query Processing | Same query semantics/output (including null, order, duplicates) | latency, results, plan stages, returned/total examined |
| Transactions | All-or-nothing order+inventory invariant on success/failure | commit/rollback correctness, errors, duration |
| Concurrency | No invalid stock/order state; outcomes under contention | throughput, latency, retries, conflicts/error rate |

## 7. Source documentation

- PostgreSQL EXPLAIN: https://www.postgresql.org/docs/current/using-explain.html
- PostgreSQL indexes: https://www.postgresql.org/docs/current/indexes.html
- MongoDB explain results: https://www.mongodb.com/docs/manual/reference/explain-results/
- MongoDB query plan: https://www.mongodb.com/docs/manual/core/query-plans/
- MongoDB transactions: https://www.mongodb.com/docs/manual/core/transactions/
