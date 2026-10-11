# Phase 1 QA / Design Freeze checklist — D8

Owner: Lead; each technical owner supplies evidence. Related: #1–#5.
**Status:** Checklist prepared; items below are NOT marked done merely because this document exists.

## A. Team coordination (Lead)
- [ ] All 5 members have GitHub repo access; corresponding Issue assignees filled.
- [ ] Board column status reflects actual progress, not just checkboxes.
- [ ] Every owner understands issue, deadline, PR policy and evidence location.
- [ ] D1 calendar date, D8 checkpoint and definition of a day/time zone confirmed.
- [ ] Kickoff/design-freeze meeting notes saved to `docs/meeting-minutes/`.
- [ ] The previous PR #16 (team policy) has independent review before merge, if appropriate; do not auto-merge.

## B. Data & environment (Member 2, verified by another machine)
- [ ] Pin Docker Compose services and PostgreSQL/MongoDB versions, record actual versions.
- [ ] PostgreSQL runs and accepts query from backend and CLI.
- [ ] MongoDB runs and accepts query; replica set initialized if multi-document transaction testing is required.
- [ ] Smoke-test real MongoDB multi-document transaction or document exactly why not yet.
- [ ] `compose.yaml` starts cleanly; secrets not committed; example env included.
- [ ] Schema/collections, data dictionary, and MongoDB embed/reference decisions documented.
- [ ] Fixed-seed data generation and reset scripts included; record counts checked.
- [ ] At least one teammate follows README from a fresh clone on a separate machine.

## C. Web foundation (Member 2; M3–M4 integrate mock/UI)
- [ ] React/Vite dev server starts using documented commands.
- [ ] Express backend starts; GET /api/health returns expected JSON.
- [ ] A real read endpoint retrieves database data and frontend displays it.
- [ ] Version/config requirements in README, no machine-local absolute paths.
- [ ] Error handling for unavailable DB and invalid request is defined.
- [ ] API specification reviewed with M3/M4, DB model choice for app MVP recorded.

## D. Topic plans
- [ ] Indexing: E1/E2/E3 plan and benchmark protocol reviewed (Lead).
- [ ] Storage: schema/model & seed/storage measurement plan supplied (M2).
- [ ] Query: inputs, predicates, join/subquery/equivalent, aggregates and expected results (M3).
- [ ] Transaction: checkout invariant, success/failure/rollback/retry cases (M4).
- [ ] Concurrency: conflicting clients, expected outcomes, reset/run test harness (M5).
- [ ] Each comparison explicitly includes PostgreSQL **and** MongoDB experiments.

## E. Assignment traceability (Lead)
- [ ] Domain and ≥10 user-facing functions (login/logout excluded) approved.
- [ ] Eight query/update types have concrete FR/test ownership: insert, delete, update, single-condition, composite-condition, join, subquery, aggregate.
- [ ] App is planned to execute smoothly on at least one DBMS; optional two-DB adapter goal labeled stretch.
- [ ] Report skeleton includes Introduction, all topics, application, Conclusions/self-assessment, References.
- [ ] Evidence, screenshots and raw benchmark data retained for final demos and report.
- [ ] Every member knows they must present their own topic; D27 rehearsal planned.

## F. D8 decision record
- Decision made (scope/schema/DBMS choice):
- Owner and approving members:
- Date:
- Open risks and uncompleted checks:
- Plan for Phase 2 and any issue scope changes:

**Gate rule:** D8 does not mean marking tasks completed without evidence. Blocked tasks remain open with owner, reason and next action. Lead records the decision before starting Phase 2.

Assignment: `Assignment_HK261_A01.pdf`, §1.2 and §3.
