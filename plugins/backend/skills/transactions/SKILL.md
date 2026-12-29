---
name: transactions
description: Load this before writing code that saves more than one thing, changes a counter, stock, balance or status, may be sent twice, or is edited by several users - transactions, races, optimistic concurrency, idempotency, EF Core patterns. Triggers - "race condition", "duplicate records", "double click", "بيتسجل مرتين", "الكمية بالسالب", "transaction".
argument-hint: "[operation]"
---
# Transactions, concurrency, idempotency

Answer in the user's language; code and identifiers in English. Lead with the answer and keep it short: this page is a checklist for you, not an outline for the reply. Schema, indexes, isolation levels and deadlock analysis: the `database` plugin. Money: `payments`.

## First

Read how the project starts transactions, handles unique violations and marks versions, and whether connection retries are on (`EnableRetryOnFailure`). Then answer:

1. **What must be true together?** That set is the transaction, and nothing else is.
2. **What if it runs twice at the same moment?** Two users, two tabs, two instances.
3. **What if it runs twice in a row?** The reply was lost and the client sent it again.
4. **What if the process stops after each line?** Name who repairs it.

## Choose the mechanism

| Situation | Use |
|---|---|
| must be unique | unique constraint; catch the violation |
| change depends only on the row's current value | one conditional `UPDATE`, check the row count |
| a person edits what they saw earlier | version token to the client and back; 409 |
| rule needs loaded objects | version token and a few retries with a fresh context |
| rule spans several rows ("at least one admin") | lock the parent row first, or serializable with retry |
| client may repeat a write | idempotency key in the same transaction |
| a state may be left only once | `UPDATE … WHERE Status = 'pending'`, row count decides who won |
| change plus message or mail | outbox row in the same transaction: `jobs` |
| two databases or a remote system | no transaction covers it: recorded steps with compensation, see `system-design` |

A lock in process memory protects one process. It is never the answer for shared data.

## Rules

- Short transactions: read and compute before, no remote call, no user input inside.
- With connection retries on, the whole block runs inside the execution strategy and starts with `ChangeTracker.Clear()`.
- After a failed `SaveChanges`, throw the context away or clear it. The failed entity stays tracked and fails the next save too.
- "Zero rows affected" is an answer: handle it.

## Handover

**Expects**, when they exist: `schema` (constraints, isolation needs) and `money-design` (states, invariants). First check one constraint in the real database or migration: is it there, with the same columns? If an invariant or a failure case is missing, ask the owner; do not invent it. **Hands on** to `review`: what is enforced where, and what was not tried.

## Most likely mistakes here

BE-16 check then act · BE-17 last write wins · BE-18 repeated request · BE-20 retry strategy and manual transaction · BE-22 remote call inside · BE-24 lock in one process. Details: skill `ai-pitfalls`.

## References

- `references/concurrency.md`: conditional update, versions, retries, multi-row rules
- `references/idempotency.md`: complete handler, what to store, edge cases
- `references/efcore.md`: tracking, bulk updates, retries, unknown commits

## Prove it

1. A test with real parallelism against the real database engine: 20 or more tasks, then check the final state, not only the replies. Samples: `../ai-pitfalls/references/control-tests.md`.
2. Remove the protection once and see the test fail. If it stays green, the tasks did not overlap; add a small delay.
3. Send the same request twice and compare effects and replies.
4. `node "${CLAUDE_PLUGIN_ROOT}/scripts/scan-backend.mjs" --only BE-19,BE-20,BE-21,BE-22,BE-24 <changed paths>`.

If only an in-memory provider is available, say that concurrency is **not verified**. Never claim "thread-safe" or "no duplicates" from a sequential test.
