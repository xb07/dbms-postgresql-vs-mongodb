# Technical report outline — DRAFT (Issue #1)

Course: Database Management Systems — Semester 261.
Project: PostgreSQL vs MongoDB for a proposed E-commerce Order & Inventory Management Web Application.

**Style target:** 7 numbered major sections, with Appendices placed after References. The assignment's highest report-structure rubric band expects an Introduction, a Conclusion with self-assessment, and References. Draft section allocations below are suggested, not grade guarantees.

## 1. Introduction (Lead)
- Domain/problem and motivation
- Goals and scope; 5 DBMS comparison topics
- Research questions and report organization
- Clarify business context in which “better DBMS” is evaluated

## 2. Application Requirements & Data Design (M2 supplies, Lead edits)
- Actor stories, >=10 non-login functions, 8 mandated query/update types (traceability table)
- PostgreSQL ERD/schema/constraints; MongoDB document model/embedding/references
- Data dictionary, dataset generation, seed, sample records, architectural decisions

## 3. Experimental Methodology (Lead coordinates, each member supplies)
- Shared environment, Docker/DB versions, reference benchmark machine
- Fairness criteria, query semantics, index definitions, sizes/selectivity, timing protocol
- Correctness checks, reproducibility, study limitations
- **3.1 Storage & management** (M2)
- **3.2 Indexing** (Lead)
- **3.3 Query processing** (M3)
- **3.4 Transactions** (M4)
- **3.5 Concurrency control** (M5)
- For each subsection: objective → theory and prior docs (cited) → implementation on both DBMSs → experiment design → measured results → analysis → application relevance → limitations.

## 4. Web Application Design & Implementation (M2–M5 supply, Lead edits)
- Architecture diagram: React/Vite ↔ Express ↔ database adapter
- Data access and API contract; justify selected DBMS for MVP
- Implemented business functions and screenshots
- Validation, error handling, setup, demo walk-through, test strategy

## 5. Results, Comparative Discussion & DBMS Recommendation (Lead)
- Summary table by each of five topics, linked to raw results/plots/queries
- Trade-offs: performance, consistency, model suitability, development cost
- Recommendation **for this application's specific workload**, not a universal winner
- Reliability/limitations; optional bonus work clearly separated from required work

## 6. Conclusion & Self-assessment (Lead + member feedback)
- Findings and whether objectives/requirements were satisfied
- Known weaknesses, measured vs unmeasured claims, future work
- Contributions of each member; lessons learned; integrity check

## 7. References (All contribute; Lead normalizes)
- Official DBMS/documentation + academically suitable sources as needed
- Cite statements, algorithms, documentation and borrowed figures/code
- Use one citation style consistently (choose IEEE or APA at kickoff)

## Appendices (not standalone major sections)
- A. Meeting minutes & team contributions
- B. Query mapping, DDL, model samples, API specification
- C. Experiment scripts, raw result links, configuration and explain plans
- D. Setup/README and full functional acceptance matrix
- E. Presentation/demo script and screenshots if useful

## Submission/ownership gates

| Deliverable | Owner | When |
|---|---|---|
| Skeleton and style decisions | Lead | D5 |
| Each topic section draft + source links + screenshots | Topic owner | D22–D23 |
| App design and evidence | M2–M5 | by D25 |
| Cross-topic analysis + self-assessment | Lead | D24–D26 |
| Whole report proofreading and reference audit | All; Lead final | D26–D28 |

**Assignment source:** `Assignment_HK261_A01.pdf`, pp. 1–4, especially §2 Outcome, §3 Assessment and §4 Bonus.
