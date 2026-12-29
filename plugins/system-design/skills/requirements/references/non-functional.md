# Non-functional requirements

An NFR is a quality with a number, a condition, and a way to check it. "Fast" is a wish.

## Quality attribute scenario

Write important NFRs in the six SEI parts. The two people forget are *environment* and *measure*.

| Part | Question | Example |
| --- | --- | --- |
| Source | Who or what causes it? | Shoppers |
| Stimulus | What happens? | 500 checkouts per second |
| Artifact | Which part? | Checkout API |
| Environment | Under what conditions? | Sale peak, one zone down |
| Response | What should happen? | Orders accepted, no duplicates |
| Measure | How do we know? | p99 ≤ 800 ms, error rate ≤ 0.1% |

## Catalogue

Go through every row. The example targets are starting points to react to, **not** recommendations.

| ID prefix | Quality | Ask | Example of a testable target |
| --- | --- | --- | --- |
| PERF | Latency | Which operation, which percentile, measured where? | Search p95 ≤ 300 ms and p99 ≤ 1 s, at the gateway, at 200 rps |
| PERF | Throughput | Average and peak? How spiky? | Sustain 1,000 orders/min for 30 min |
| SCAL | Growth | What grows: users, data, tenants, by how much, by when? | 10× current orders with added instances only, no redesign |
| AVAIL | Availability | What does an hour down cost? Which flows matter? | Checkout 99.9% per 30 days; reports 99% |
| REL | Correctness | What must never happen? | No order is charged twice; checked by a daily job |
| DR | Recovery | How much data may be lost? How long to restore? | RPO ≤ 5 min, RTO ≤ 1 h, proven by a restore drill each quarter |
| CONS | Consistency | How stale may each read be? | Own writes visible immediately; catalogue ≤ 60 s stale |
| SEC | Security | Assets, attackers, authentication, authorisation, secrets? | Meets OWASP ASVS level 2; no cross-tenant read in the authorisation test suite |
| PRIV | Privacy | Which personal data, why, how long, where stored? | Personal data erased within 30 days of a request |
| COMP | Compliance | Which law, contract or standard applies? | Named and confirmed by the owner, never guessed |
| OBS | Observability | How will we find out it broke, before users tell us? | SLO burn alert within 5 min; every request traceable by ID |
| MAINT | Maintainability | Who changes it, how often? | New provider added without editing order code |
| DEPL | Deployability | How often, how safely? | Zero-downtime deploy; rollback ≤ 10 min |
| TEST | Testability | Can it run without real third parties? | Full flow runs in CI against fakes |
| USAB | Accessibility | Who uses it, on what? | WCAG 2.2 AA; usable at 320 px; full RTL |
| COMPAT | Compatibility | Which clients, versions, integrations? | API v1 supported 12 months after v2 |
| COST | Cost | What is affordable per user or per month? | ≤ $X per month at Y users, with a budget alert |
| SAFE | Safety | Can a failure hurt someone? | Defined with a domain expert |

These map onto ISO/IEC 25010:2023, whose nine characteristics are functional suitability, performance efficiency, compatibility, interaction capability, reliability, security, maintainability, flexibility and safety. Cost, recovery and compliance are added because they change designs.

## Getting the number when nobody has one

- **Measure today.** Current p95 and peak are better than any guess.
- **Ask for the cost of failure.** "If checkout is down for an hour on a Friday, what happens?" gives an availability target.
- **Offer two priced options.** "99.9% is about 43 minutes down a month on one region. 99.99% is about 4 minutes and needs multi-zone, automated failover and on-call. Which?"
- **Split by flow.** One number for the whole system is usually wrong for most of it.

`node "${CLAUDE_PLUGIN_ROOT}/scripts/estimate.mjs" --slo 99.9` prints the error budget.

## SLI, SLO, SLA

- **SLI**: the measurement (good requests ÷ valid requests).
- **SLO**: the internal target, over a window. The gap to 100% is the error budget; spend it on releases.
- **SLA**: the contract, with consequences. Keep it looser than the SLO.

A service can't promise more than its hard dependencies in series. Three at 99.9% give about 99.7%.

## NFRs that fight each other

Say which one wins, because the design will have to choose anyway.

- Consistency vs latency and availability
- Security vs usability
- Throughput (batching) vs latency
- Durability (synchronous replication) vs write latency
- Flexibility vs delivery speed
- Everything vs cost
