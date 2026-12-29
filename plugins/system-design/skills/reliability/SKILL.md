---
name: reliability
description: 'Load this when asking what happens if a part fails, or how a system comes back: outages, double or lost work, suppliers down, failover, backup and restore targets, reconciliation. Triggers: "what if it goes down", "make this reliable", "RPO/RTO", "disaster recovery", "customers were booked twice", "لو السيرفر وقع", "الطلب اتكرر", "نرجع إزاي".'
argument-hint: "[flow or system]"
---

# Reliability

Goal: for each critical flow, a known answer to every failure and a tested way back. Reply in the user's language. Lead with the answer and keep it short: this page is a checklist for you, not an outline for the reply.

Neighbours: during a live incident, and for running backups and servers, use `operations`. Retry and job code is `backend`. Restoring a database is `database:operate`. Money flows also need `payments`.

## Procedure

1. **Pick the flows that hurt.** Two to four, each with what an hour of downtime and a minute of lost data cost. The owner answers this, not you.
2. **Read how it fails today.** Timeouts, retries, transactions, consumers, jobs, health checks and the installed versions of the libraries behind them; defaults differ between versions. Read past incidents.
3. **Fill the failure walk**, one row per call: slow, down, duplicated, done but reply lost, detected by. → `../design/references/reliability.md`
4. **Follow half-finished work.** For each point where the process can die, say what state remains, who finds it and who finishes it. → `references/recovery.md`
5. **Plan the way back** from overload, a bad release, bad data, a lost machine and a lost region. → `references/recovery.md`
6. **Compare with real outages.** → `references/incident-lessons.md`
7. **Rank and choose.** Harm × likelihood against cost. Removing a dependency from the flow often beats protecting it.
8. **Write one test or drill per serious row** and give it to `testing` or `operations`.

Lint a written design: `node "${CLAUDE_PLUGIN_ROOT}/scripts/lint-design.mjs" <design.md>`

## Mistakes to expect here

- SD-29 retries in every layer, or on operations that cannot repeat.
- SD-30 a timeout recorded as a failure.
- SD-31 a fallback nobody has run at full load.
- SD-32 the design survives the fault but not the backlog.
- SD-34 a replica called a backup, a restore nobody tried.
- SD-36 no signal that a customer flow has stopped.

Explanations are in the `ai-pitfalls` skill.

## Output

Flows with their targets · failure walk · stuck states and who resolves them · recovery steps with times · tests and drills · risks accepted, by whom.

## Prove it

- Each serious row has a test that causes the fault: kill the process between two steps, drop the reply after the work, deliver a message twice, turn the cache off. Run it in a test environment, never on production without the owner's approval.
- A restore counts when it was done: date, duration, data age, and a check that the application works on it.
- When a drill fails, record the real time as the current RTO and fix the step. Do not change the target to fit.
- Before a test ran, say "designed to survive …; not tested". Do not write "no data loss", "zero downtime" or "self-healing".
