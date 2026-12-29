---
name: jobs
description: Load this before writing work that runs outside the request - background services, schedulers, queues, consumers, outbox, e-mails, imports, clean-up, reports - or when jobs run twice, stop, or lose items. Triggers - "background job", "send email after", "queue", "cron", "hosted service", "شغل في الخلفية", "الـ job بيشتغل مرتين", "الرسايل بتضيع".
argument-hint: "[job or symptom]"
---
# Background work

Answer in the user's language; code and identifiers in English. Lead with the answer and keep it short: this page is a checklist for you, not an outline for the reply. Whether to have a broker at all, and flows between services: `system-design`.

## First

Read what the project already has: a scheduler, a queue table, a library, how many instances run, how deployments stop them. Read the runtime version: worker behaviour on failure differs between .NET 10 and 11 (`../build/references/dotnet-versions.md`).

Then ask: **if this work is lost, who notices, and when?**

| Answer | Use |
|---|---|
| nobody cares (warm a cache) | bounded in-memory channel and a worker |
| the user would ("no mail came") | a row written in the same transaction, then a worker |
| it follows from a change in our database | outbox: `references/outbox.md` |
| it runs at a time of day | a scheduler, or a loop that claims a due row |
| other systems consume it, many consumers, replay | a broker, plus the outbox in front of it |
| it takes minutes and the user waits | 202 with a status row the client can read |

A database table is enough for most applications: one thing to run, one transaction, visible with SQL. Move to a broker for a measured reason.

## Rules for every worker

1. **Runs twice.** At-least-once is what you get. Make the effect idempotent.
2. **Two instances.** Claim work in the database with a lease. A deployment runs two for a while even if you "only have one".
3. **Throws.** Catch per item; log with the item's ID; go on.
4. **Dies halfway.** The lease expires and another run finishes. Write progress in small transactions.
5. **Poison item.** Count attempts, back off, stop after a limit and put it where a person sees it.
6. **Stops.** Take the token between items; finish the current one within the shutdown time.
7. **Fails silently.** Report the age of the oldest waiting item. A worker that has stopped logs nothing.
8. **Carries context.** Store tenant, language and trace ID in the message; there is no request to take them from.

## Most likely mistakes here

BE-06 worker never registered · BE-23 save then publish · BE-27 fire and forget · BE-28 timeout ends the loop · BE-29 dies or doubles · BE-32 queue without limit. Details: skill `ai-pitfalls`.

## References

- `references/workers.md`: hosted services, timers, channels, schedules, shutdown, libraries
- `references/outbox.md`: complete dispatcher with leases, retries, clean-up
- `references/messaging.md`: consumers, inbox, order, retries, dead letters, schemas

## Prove it

1. See it run: its log line at start and one processed item in the database.
2. Make one item fail and the next succeed. Throw a `TaskCanceledException`, because timeouts look like that.
3. Run two instances over 100 items: 100 effects, none twice.
4. Kill the process in the middle (`kill -9`, `Stop-Process -Force`), start again, and count.
5. `node "${CLAUDE_PLUGIN_ROOT}/scripts/check-wiring.mjs" <solution folder>` for ASP.NET Core.

Samples: `../ai-pitfalls/references/control-tests.md`. What you did not try, list as untried. Never promise "exactly once": say "at least once, with an idempotent effect".
