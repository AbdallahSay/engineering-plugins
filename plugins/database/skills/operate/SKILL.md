---
name: operate
description: Load this before planning or judging backups, restores, engine upgrades, database logins, monitoring or an MCP server on a database, and during an incident such as a full disk or lost data. Triggers - "backup", "restore", "disk is full", "upgrade SQL Server", "نسخ احتياطي", "استرجاع البيانات", "مسحت بيانات بالغلط", "السيرفر وقع".
argument-hint: "[question, plan or incident]"
---

# Running a database

Goal: data that can be brought back within a time that was measured. Reply in the user's language. Lead with the answer and keep it short: this page is a checklist for you, not an outline for the reply.

**Something is broken now?** Open `references/incidents.md` first. The first rule is to write nothing until you know what is lost.

## Procedure for a plan or a check

1. **Two numbers from the business**: how much data may be lost (RPO), and how long may it take (RTO). Without them no plan is right or wrong.
2. **What exists**: engine, version, edition, size, recovery model or WAL archiving, replicas, schedule, where the copies are, who can delete them, encryption keys, **date of the last restore test and how long it took** (ask for both).
3. **Compare.** Nightly full backups lose up to a day. A replica repeats a mistaken DELETE within seconds and is no backup.
4. **Design**: `references/sql-server.md` or `references/postgresql.md`.
5. **Restore test** on another server: time it, check integrity, run a known business query. Repeat on schedule, with an alert when it fails *or does not run*.
6. **Watch**: age of the last good backup and last restore, free disk and its trend, replica delay, longest transaction, failed jobs, connections near the limit, a daily query for the two or three rules whose breach would ruin customers, expiry of certificates and of engine support.

| Copy survives | Needs |
| --- | --- |
| Disk failure | another machine |
| Server or account taken over | another account, copies that cannot be deleted for N days |
| Mistake noticed after a week | retention longer than the time to notice |
| Loss of the key server | certificates and keys stored elsewhere, and tested |

Logins: `references/mcp.md` has the least-privilege scripts, for people, applications and AI tools alike. Attackers and secrets: `app-security`.

## Where AI goes wrong here

- "Backups are configured, you are covered" (DB-40).
- Running the fix on the only copy (DB-41).
- Assuming edition, recovery model or schedule (DB-44).
- `REPAIR_ALLOW_DATA_LOSS`, deleting WAL or log files, or shrinking, as a first step.

## Prove it

- The restore log: file used, time taken, integrity result, row count or latest order time compared with production.
- RPO is proven by restoring to a chosen minute, RTO by the clock, people and DNS included.
- If a restore fails, that is an incident today, even with production healthy.
- Do not claim "covered", "safe" or "recoverable" from a green backup job. Say when the last restore was done, or that nobody knows.
- Never run production commands yourself. Hand over the script, the expected output and the stop condition.
