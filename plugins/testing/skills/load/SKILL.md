---
name: load
description: Load before measuring speed or capacity, or writing load, stress, spike or soak tests with k6, NBomber or similar, and before saying how many users a system can take. Triggers - "load test", "stress test", "how many users can it handle", "k6", "performance test", "اختبار ضغط", "هيستحمل كام مستخدم".
argument-hint: "[endpoint, journey or target]"
---

# Load and performance tests

Goal: a number that answers a decision, from a test that resembles real use. Reply in the user's language. Lead with the answer and keep it short: this page is a checklist for you, not an outline for the reply.

## Stop first

- **Whose system is it?** Send load only to systems that the user owns, at an address the user gave for this test. Never to third parties, and never to production without the owner's explicit yes, a time window, a stop rule and a person watching (**TE-42**). Hosting and CDN providers have their own rules; check them.
- Fake the outside services behind the system (payments, mail, SMS, maps), or you test and pay for them too.
- Write the question down: "Can the menu page serve 40 requests a second on the current server with p95 below 500 ms?" Without a target, agree on one or call the result a baseline.

## Procedure

1. **Workload** from logs, or from arithmetic that you show → `references/workload-and-k6.md`.
2. **Data** at real size. A query on 50 rows is fast in any design.
3. **Environment** close to production; write down the differences. Release build, real database engine, warm start separate from cold.
4. **Script** with arrival rate, checks *and* thresholds, varied data.
5. **Smoke run** with one user: are the answers right? Fast errors look like great performance.
6. **Measure**, watching the server too: CPU, memory, connections, database waits, errors.
7. **Find the limit**: raise the rate in steps until a threshold breaks, and name the first resource that ran out.
8. **Repeat** at least three times. If runs differ by more than the change that you want to see, the result can't show it.

## Most likely mistakes here

- **TE-41** a fixed number of looping users: when the server slows, they send less, and the numbers look fine. Also averages, and checks without thresholds.
- **TE-42** pointing the script at a live or foreign system.
- **TE-06** counting requests without looking at the answers.
- **TE-50** invented targets or traffic. Mark each number as measured, given or assumed.

## Prove it

- Set a threshold that must fail (`p(95)<1`) once: the run must end with a non-zero exit code. Restore it.
- Pause the tested process for ten seconds during a trial run on your own machine. The maximum and high percentiles must jump. If they don't, the tool hides stalls.
- `dropped_iterations` is 0 and the load generator's CPU isn't at its limit; otherwise you measured your laptop.
- The server's own request count matches the tool's.

Report: question, workload, environment and differences, p50/p95/p99 and maximum, error rate, throughput, limit and its cause, spread over runs, and what this doesn't show. Never turn "500 requests a second here" into "handles 10,000 users" without the arithmetic. If it wasn't run, deliver the script and say **not run**.

Fixing what you find: `database`, `backend` or `system-design:design`.
