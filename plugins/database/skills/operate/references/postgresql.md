# PostgreSQL: backup, restore, upgrade

Sources: [backup](https://www.postgresql.org/docs/current/backup.html), [continuous archiving](https://www.postgresql.org/docs/current/continuous-archiving.html), [pg_upgrade](https://www.postgresql.org/docs/current/pgupgrade.html), [versions](https://www.postgresql.org/support/versioning/). Checked December 2026.

## Two kinds of backup

GitLab's dumps [had been failing](https://about.gitlab.com/blog/postmortem-of-database-outage-of-january-31/) for want of the right client version, and the warning emails were rejected. So: a dump client at least as new as the server, a check that the *file* exists with a plausible size, and an alert when no success is reported.

| | `pg_dump` | Base backup + WAL archive |
| --- | --- | --- |
| Restore to | the moment the dump began | any moment since the base backup |
| Content | one database | the whole cluster |
| Other version or platform | yes | no |
| Speed for a large database | slow, indexes are rebuilt | speed of copying |
| Good for | small systems, moving, one table | anything with an RPO under a day |

- `pg_dump` contains no roles and no tablespaces: add `pg_dumpall --globals-only`. Statistics are not included by default: run `ANALYZE` after restoring, or everything is slow.
- Use the custom or directory format (`-Fc`, `-Fd -j 4`), which allows a parallel restore and one table only.
- `pg_restore` goes on after errors. Use `--exit-on-error`, or `--single-transaction`, and read the output.
- Point-in-time recovery needs `archive_mode = on`, `wal_level` of at least `replica`, and an **unbroken** WAL archive. An `archive_command` that reports success without a safe copy destroys the plan in silence.
- [pgBackRest](https://pgbackrest.org) or a similar tool handles retention, checksums and restoring; your own shell script will miss a case.
- `pg_verifybackup` checks files against the manifest. The documentation itself says to do test restores as well.

```bash
pg_dump -Fc -d shop -f shop.dump
createdb shop_check
pg_restore --exit-on-error --no-owner -j 4 -d shop_check shop.dump
psql -d shop_check -v ON_ERROR_STOP=1 -c "ANALYZE" -c "SELECT count(*), max(created_at) FROM orders"
```

`psql -f` also continues after errors unless `ON_ERROR_STOP` is set.

## Restore to a minute

New directory, base backup, `restore_command`, `recovery_target_time = '2026-05-04 10:07:00+03'` **with the zone**, an empty `recovery.signal` file, start. The server pauses at the target by default: look at the data before `pg_wal_replay_resume()`. After promotion a new timeline begins; take a new base backup.

To bring back one table, restore beside production and copy it across with `pg_dump -t`.

## Things that stop the server

| Danger | Watch | Act |
| --- | --- | --- |
| WAL fills the disk | failed archiving (`pg_stat_archiver`), abandoned replication slots (`pg_replication_slots`) | fix the cause. **Never delete files in `pg_wal`.** `max_slot_wal_keep_size` limits slots |
| Transaction ID wraparound | `SELECT datname, age(datfrozenxid) FROM pg_database` | above a few hundred million, find what stops vacuum: old transactions, slots, prepared transactions. Never switch autovacuum off. With it on, [Sentry](https://blog.sentry.io/transaction-id-wraparound-in-postgres/) still lost most of a working day, because one huge table was not vacuumed in time |
| Connections used up | `pg_stat_activity` by state | pool; `idle_in_transaction_session_timeout`; the reserved superuser connection lets you in |
| Out of memory | `work_mem` × connections | lower it; fewer connections |

## Upgrade

- **Minor** (18.6 to 18.7): new binaries and a restart. Do them soon; read the notes, since a few ask for a REINDEX.
- **Major**: `pg_upgrade --check` first, then the upgrade (`--link` is fast, and the old cluster cannot be started safely once the new one has run), or logical replication for a short interruption, or dump and restore.
- Planner statistics: carried over from 18 on, without extended statistics. Before that, run `vacuumdb --all --analyze-in-stages` immediately.
- Extensions need their own upgrade: `ALTER EXTENSION … UPDATE`.
- Logical replication does not copy sequences by default nor DDL. Set the sequences on the new side before switching.
- **Operating system or ICU changes can alter sorting.** Indexes on text then return wrong results without an error, and unique indexes let duplicates in. A new base image is enough. Compare `collversion` with the actual version, REINDEX the text indexes, then `ALTER DATABASE … REFRESH COLLATION VERSION`. The same applies when a replica runs another OS. The [large break](https://wiki.postgresql.org/wiki/Locale_data_changes) was glibc 2.28: Debian 10, Ubuntu 18.10, RHEL 8. `pg_dump` and logical replication are not affected, nor is the `C` locale; `pg_upgrade` does not help.
- Version 14 is at the end of its support: check the versions page and plan.

## Roles

- The application is not owner of the tables and not superuser. A migration role owns them.
- `ALTER DEFAULT PRIVILEGES FOR ROLE migrator …`: without it, each new table is unreadable for the application.
- From 15, the `public` schema no longer lets every user create objects. Old databases that were upgraded keep the open setting: `REVOKE CREATE ON SCHEMA public FROM PUBLIC`.
- Settings for each role (`ALTER ROLE app SET lock_timeout = '5s'`) protect the server from one application.

## Containers and managed services

- A container without a volume is a database that disappears. With one, the image's **major** version must match the data directory.
- A managed service's snapshot restores to a **new** instance: practise the change of address. Snapshots often disappear with the instance; keep a copy in another account.
