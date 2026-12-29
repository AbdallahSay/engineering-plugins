---
name: concurrency
description: Load this before writing code where two users, requests or jobs can touch the same row, and for deadlocks, blocking, lost updates or overselling - isolation levels, locks, tokens, queues in tables. Triggers - "race condition", "deadlock", "double booking", "oversold", "transaction isolation", "اتباع مرتين", "حجز مكرر", "الجدول مقفول".
argument-hint: "[code, scenario or deadlock report]"
---

# Concurrency

Goal: the rule holds when two things happen at once, and nobody waits longer than needed. Reply in the user's language. Lead with the answer and keep it short: this page is a checklist for you, not an outline for the reply. Money movements also need `payments`.

## Procedure

1. **Name the invariant**: "a seat has one booking", "stock never falls below zero". Without this sentence no mechanism can be judged.
2. **Draw the interleaving**: two columns, A and B, step by step. Show the step at which the rule breaks.
3. **Pick the first mechanism that holds it.**

| Invariant | Mechanism |
| --- | --- |
| At most one row like this | unique constraint; the second one fails |
| Number stays in a range | one conditional UPDATE, row count checked, with a CHECK behind it |
| Nobody overwrites an edit they have not seen | concurrency token, 409 to the user |
| Decision based on several rows | lock the parent row first, or SERIALIZABLE with retries |
| Only one worker takes a job | claim in one statement, `READPAST` or `SKIP LOCKED` |
| One run at a time across servers | application or advisory lock, tied to the transaction |

4. Details: `references/isolation.md`, `references/patterns.md`. For an incident: `references/deadlocks-and-blocking.md`.
5. **Keep transactions short**: no HTTP call, no user input, no file work inside. Touch tables in the same order everywhere.
6. **Decide what the loser sees**: conflict, "sold out", or a silent retry. This is a product decision.

"Wrap it in a transaction" is not an answer. At READ COMMITTED, two transactions can both read 1 and both write 0.

A `lock` or `SemaphoreSlim` in the application holds only for one process, and there will be a second one.

## Where AI goes wrong here

- Read, check in code, write (DB-34); check then insert (DB-09).
- `MERGE` or `IF EXISTS` believed to be atomic (DB-36).
- NOLOCK to end blocking (DB-35).
- Retrying everything, or swallowing the error (DB-37).
- The flaky test is skipped, though it found the race (DB-47).

## Prove it

- A test with 8 or more truly parallel operations against the real engine; the example is in `skills/review/references/checks.md`. It must fail with the old code. Run it 50 times.
- Show the final state: rows, stock, number of successes, and not only "no exception".
- For a deadlock: the report before, and the same load without deadlocks after.
- Force the retry path once (raise the error in a test). Untested retry code usually keeps old entities or repeats a side effect.
- If the test cannot be run, deliver the interleaving and say that it is reasoned, not tested. Never write "thread-safe" or "race-free" on the strength of reading.
