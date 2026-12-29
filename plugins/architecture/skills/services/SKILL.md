---
name: services
description: Decide whether to extract a service from a codebase or merge services back, and do the code side safely - fit test, order of steps, shared code, data ownership, distributed monolith symptoms. Triggers - "extract a microservice", "split the monolith", "merge these services", "distributed monolith", "نفصل السيرفس دي", "نرجع مونوليث".
argument-hint: "[part to extract, or services to merge]"
---

# Extract or merge services

Goal: a separate deployable only where it pays, and a merge where it doesn't. Reply in the user's language. Lead with the answer and keep it short: this page is a checklist for you, not an outline for the reply. Capacity, brokers, delivery guarantees and failure between services: `system-design:design`. A full review of whether running services work alone: a microservices review skill, if installed.

## Before deciding

Read the decision records, deployment files and history. Measure: `coupling.mjs` with each service or module as a module, and the list of releases. Ask for the event that started this wish; "we want to be modern" is not one.

## Fit test for extracting

One clear yes in the first group, and yes to **all** in the second.

**Why now**
- Another team must release this part alone and is blocked today.
- It has a proven different need: load, hardware, runtime, isolation of data or crashes.

**Ready**
- It already is a module with a contract, and no other code reads its tables.
- No invariant needs it and another part in one transaction.
- The team can operate one more thing: deploy, monitor, trace, roll back, on call.
- Its callers can live with it being slow or absent, and someone has decided what users see then.

Missing "ready": build the module first; that work is useful either way. Missing "why now": stop, and record the sign that would change it.

**Cheaper answers to try first**: a background worker from the same codebase, a second instance with a different role, a read replica or cache, a faster pipeline, a module with an owner.

Steps → `references/extract.md` · Merging back → `references/merge.md`

## Likely failures in this job

AR-04 services for one team · AR-45 a new service on the old database · AR-46 events lost between commit and publish · AR-40 invented load numbers · AR-26 the old code path left alive beside the service.

## Prove it

- The part was deployed alone, with a visible change, without touching the others. Until then it is not independent, whatever the diagram says.
- Stop it in a test environment: the rest behaves as decided.
- The old database login can't read the new service's data, and the other way round.
- If a check fails, route back to the old path, which you kept for exactly this, and correct the boundary.
- Don't claim better scaling or speed without a measurement before and after.
