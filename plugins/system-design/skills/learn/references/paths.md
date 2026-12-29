# Learning paths

All items are in `library.md`. Do the exercise; reading alone fades.

## From zero: four weeks

1. **What and how well.** EARS, the SLO chapter, the C4 talk. *Do*: write five FRs and five NFRs for an app you use daily, then run the linter.
2. **The boring core.** CS75 scalability lecture, Use The Index Luke. *Do*: take the slowest query in a project, read its plan, fix it.
3. **Things fail.** Timeouts and retries, cascading failures, idempotent APIs. *Do*: fill the failure-walk table for one real flow.
4. **Put it together.** System Design Primer, the delivery framework. *Do*: design a booking system end to end and have the `review` skill attack it.

## Working backend developer: deeper

1. Kleppmann's transactions talk, PostgreSQL isolation page. *Do*: reproduce a lost update and write skew in two terminals.
2. Outbox, saga, Starbucks. *Do*: find a dual write in your code and fix it.
3. Dynamo, then Life beyond distributed transactions.
4. Kleppmann's lecture series, one lecture a week, with DDIA beside it.
5. The tail at scale, How NOT to measure latency. *Do*: re-run an old load test with an open model and compare p99.

## By problem

| Problem | Read or watch |
| --- | --- |
| Duplicates | Idempotent APIs, idempotent receiver, outbox |
| Database slow | Use The Index Luke, then caching strategies, then the Figma story |
| One outage takes everything down | Cascading failures, load shedding, metastability |
| Considering microservices | Monolith first, the Newman and Fowler talk |
| Two users overwrite each other | PostgreSQL isolation, the transactions talk |
| Alerts are noise | Implementing SLOs, Alerting on SLOs |
| Requirements are vague | EARS, QAW, arc42 quality model |
| Need a distributed lock | Kleppmann's locking article, before writing any code |
