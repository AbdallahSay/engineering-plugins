# Incidents

Order: **stop the damage, keep the evidence, understand, restore beside, repair, prevent.** One person decides, one types, one writes down the time of each step. Claude proposes commands and reads output; a person runs them.

Before anything on the server: `SELECT @@SERVERNAME, DB_NAME(), SUSER_SNAME();` or `SELECT inet_server_addr(), current_database(), current_user;`. In a [well-known public case](https://about.gitlab.com/blog/postmortem-of-database-outage-of-january-31/) an engineer removed the data directory of the wrong server, and several backup methods turned out not to have worked.

## Deleted or changed by mistake

1. Is the transaction still open? `ROLLBACK`. Do not close the window.
2. Stop the writer: the job, the endpoint, the user. Not the whole system unless damage goes on.
3. Write down the exact time. Take a log backup now (SQL Server), or check that WAL is archived (PostgreSQL). Suspend jobs that would remove old backups.
4. Restore **under another name** to the minute before.
5. Compare by key: rows missing, rows changed since. Bring back only what is lost; new correct work stays.
6. Insert parents first, keep the original IDs (`IDENTITY_INSERT`), and check triggers and outgoing messages so that customers do not receive old emails again.
7. Compare counts and sums, let the owner of the data confirm, then go on.

If temporal tables, an audit table, CDC or a delayed replica exist, they are often faster than the backup.

## Disk full

| Full | First step | Not |
| --- | --- | --- |
| SQL Server log | see `log_reuse_wait_desc`; back up the log, end the old transaction, or add a file on another disk | delete the `.ldf`; switch to SIMPLE without knowing that the chain ends |
| PostgreSQL `pg_wal` | fix archiving, drop the dead slot, then CHECKPOINT | delete WAL files by hand |
| Data | extend the disk; remove old backups **after** checking that newer ones exist elsewhere | shrink or `VACUUM FULL`, which need space themselves |
| tempdb or temporary files | end the query that fills it | restart as routine: the same query comes back |

Afterwards: an alert at 80%, with the trend.

## Everything is slow or refused

1. Active sessions and the head of the blocking chain (`concurrency/references/deadlocks-and-blocking.md`).
2. What changed: deploy, migration, job, statistics, traffic, a customer's import.
3. One query using most resources? Stop that one; force its earlier plan if Query Store has it.
4. Connections used up: find who holds them. Raising the limit usually moves the collapse from the pool to the server.
5. Only then restart. It clears the evidence, the cache and the counters, so save the views' output first.

## Corruption (error 823, 824, 825, "invalid page", "could not read block")

Hardware until proven otherwise. No repair, no detach, no restart loop. Copy the files if possible, run the integrity check on a copy, find the last clean backup, restore to other hardware. A damaged nonclustered index can be rebuilt; damaged data comes from the backup. Replicas and SQL Server availability groups may hold a good copy.

## A migration failed halfway

Keep the error text. Compare the real schema with `__EFMigrationsHistory` or the tool's own table. Then choose: finish by hand the exact missing statements, or undo exactly the ones that ran. Do not edit the history table before the schema matches. An interrupted concurrent index leaves an invalid one to drop.

## Leaked credentials or data

Hand over to `app-security`. In the database: new password for the login, end its sessions (a changed password does not close open ones), save the audit data, then look at what this login could read.

## After it

| Question | Result |
| --- | --- |
| How did we notice, and how late? | an alert |
| What made it possible? | a right removed, a constraint, a script. "Be more careful" is not an action |
| Which step took longest? | rehearse it |
| Was a backup or document wrong? | correct it today |

Send no estimate to customers before the restore has been timed once. Say what is known, what is not, and when the next message comes.
