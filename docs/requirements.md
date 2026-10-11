# Application requirements — DRAFT for Design Freeze (Issue #1)

> Status: **PROPOSED**, NOT YET APPROVED. Domain proposed from team discussions: **E-commerce Order & Inventory Management**. Lead reviews business scope; Member 2 owns physical data models. No schema/DBMS architecture is frozen by this document.
>
> Course source: `Assignment_HK261_A01.pdf`, §1.2 (application domain, 5 DBMS topics, requirements) and §3 (rubric). Assignment requires **at least 2 × number of members** functional requirements, not counting login/logout: **minimum 10** for 5 members; and query/update types a–h.

## 1. Project goal and acceptance

Build a demonstrable web application (React/Vite + Express) for order and inventory management, backed by **at least one** of PostgreSQL or MongoDB. In parallel, demonstrate and compare **both** DBMSs for storage/management, indexing, query processing, transaction, and concurrency control. Conclusions must be conditional on the chosen data model, workload and experimental results.

**MVP definition:** at least 10 distinct user-facing business functions; complete coverage of 8 required query/update types; runnable on one DBMS; tested demonstrations on both DBMSs for all five technical topics; setup instructions and reproducible seed.

**Stretch goal (decision pending):** DB adapter/selector so the same web workflows can be demonstrated on both DBMSs. This is *not* a strict application requirement in the PDF. Do not make it a blocker for the MVP if time is limited.

## 2. User roles and workflows (proposed)

- Store administrator: manages products, categories and inventory, reviews orders and reports.
- Customer/order operator: creates customer records, places and cancels orders, looks up history.
- Workflow: manage catalog → browse/search → place order → update inventory atomically → inspect order/report → test simultaneous checkout.

No real payment gateway and no sensitive customer information in demonstration data.

## 3. Functional requirements (12 proposed, not including login/logout)

| ID | User action / testable acceptance | Responsible app owner | Candidate API (draft) | Data operation |
|---|---|---|---|---|
| FR01 | Create product with validated required fields and persist it | M2 | POST /api/products | INSERT |
| FR02 | Edit product attributes; reload confirms update | M2 | PATCH /api/products/:id | UPDATE |
| FR03 | Delete/deactivate product with documented rule for referenced orders | M2 | DELETE /api/products/:id | DELETE |
| FR04 | List and view product by identifier | M2 | GET /api/products/:id | single condition |
| FR05 | Find/filter products by category, price interval and stock | M3 | GET /api/products?category=...&minPrice=... | composite condition |
| FR06 | Register a customer with validation | M2 | POST /api/customers | INSERT |
| FR07 | Update stock for a product and display resulting quantity | M2 / M5 QA | PATCH /api/inventory/:productId | UPDATE |
| FR08 | Create order/checkout with one or more items and deduct stock correctly | M4 | POST /api/orders/checkout | transaction |
| FR09 | Cancel an eligible order with consistent inventory restoration policy | M4 | POST /api/orders/:id/cancel | transaction/update |
| FR10 | View order details including related customer and items | M4 / M3 query | GET /api/orders/:id | JOIN / $lookup equivalent |
| FR11 | Search customers/products by a derived order criterion | M3 | GET /api/reports/customer-activity | subquery/equivalent |
| FR12 | View sales totals and top products in analytics dashboard | M3 | GET /api/reports/sales | aggregate |

**Important:** FRs, endpoints, responsibilities and even domain are proposals; finalize with M2–M5 at D2. For MongoDB, a functional equivalent to SQL JOIN/subquery may require aggregation pipelines (`$lookup`, nested stages) or a justified equivalent data-model operation, and must be explicitly explained. Avoid claiming the syntax or execution mechanism is identical.

## 4. Mandatory query/update coverage matrix

| Assignment type | Target FR/demo | Evidence expected |
|---|---|---|
| a. Insert | FR01 or FR06 | Before/after persisted data and API response |
| b. Delete | FR03 | Successful deletion/deactivation with recorded semantics |
| c. Update | FR02 or FR07 | Update and read-back |
| d. Query single condition | FR04 | Predicate, result, expected value |
| e. Query composite condition | FR05 | Two or more conditions and expected result |
| f. Query with join | FR10 | PostgreSQL JOIN; MongoDB `$lookup` or documented equivalent |
| g. Query with subquery | FR11 | SQL nested query; MongoDB equivalent business logic with explanation |
| h. Query with aggregate functions | FR12 | Count/SUM/GROUP BY; MongoDB aggregation equivalent |

**Test gate:** Member 3 and Lead verify all eight types using runnable query examples, not only frontend screenshots.

## 5. Non-functional acceptance (team rules, not grade statements)

- Clean setup via documented commands. No machine-specific absolute paths or secrets in Git.
- Seed/reset reproducible with fixed random seed and documented record counts, on both databases.
- Order invariants: no negative stock, no incomplete committed order, rules for cancel/retry written by M4.
- API error responses documented; frontend states include success, invalid input, empty/loading and failure.
- Member 5 verifies concurrent operation outcomes and stores raw logs.
- Logs and sample records contain no real personal information.
- Every topic includes runnable steps and proof (scripts, expected vs actual, raw results, screenshots).

## 6. Dependencies and decisions to close at D2–D5

| Question / decision | Owner | Due |
|---|---|---|
| Confirm e-commerce domain and 10+ FR scope | Lead + all | D2 |
| Choose MVP app DBMS; decide whether switchable adapter is a stretch goal | Lead + M2/M4 | D2 |
| Publish logical ERD, MongoDB embed/reference design and data dictionary | M2 | D5 |
| Pin DB image versions, Node version, seed and environment specification | M2 | D5 |
| Approve API contract for all endpoints and common response/error shape | Lead + M2–M4 | D5 |
| Approve transaction/concurrency invariants | M4 + M5, Lead reviews | D5 |
| Confirm query equivalence on both DBMSs | M3 + M2, Lead reviews | D8 |

## 7. Sources

- Course assignment: `Assignment_HK261_A01.pdf`, pp. 1–4, especially §1.2 and §3.
- PostgreSQL queries: https://www.postgresql.org/docs/current/queries.html
- MongoDB aggregation: https://www.mongodb.com/docs/manual/aggregation/
- MongoDB `$lookup`: https://www.mongodb.com/docs/manual/reference/operator/aggregation/lookup/
