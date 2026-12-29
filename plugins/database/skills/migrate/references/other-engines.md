# MySQL, SQLite and other migration tools

## MySQL 8.4 (InnoDB)

Source: [online DDL operations](https://dev.mysql.com/doc/refman/8.4/en/innodb-online-ddl-operations.html).

| Operation | INSTANT | Table usable for writes |
| --- | --- | --- |
| Add or drop a column | yes, with limits | yes |
| Rename a column | yes, unless another table's foreign key refers to it | yes |
| Longer VARCHAR | no, in place | yes, but only while the length byte count stays the same (up to 255 bytes, or above it) |
| Change a data type | no, **copy** | **no** |
| NULL to NOT NULL | no, rebuilds in place | yes; fails on existing NULLs in strict mode |
| Add a secondary index | no, in place | yes |
| Add a foreign key | no; in place only with `foreign_key_checks=OFF`, otherwise copy | yes in place, no when copying |

- Name the algorithm, so the server refuses instead of silently copying: `ALTER TABLE orders ADD COLUMN region_id INT, ALGORITHM=INSTANT;`. For others: `ALGORITHM=INPLACE, LOCK=NONE`.
- **DDL commits.** Each statement ends the open transaction, so a migration of five statements that fails at the third stays at two. One statement for each migration.
- Every ALTER needs an exclusive metadata lock at some moment and waits for open transactions, with new queries queueing behind it. Set `lock_wait_timeout` for the session; the default is far too long for this.
- In-place work is replayed on replicas as one long statement, and they fall behind. For very large tables, [gh-ost](https://github.com/github/gh-ost) copies the table outside and throttles.
- INSTANT changes add row versions, up to a limit; a rebuild resets them.

## SQLite

ALTER TABLE can rename, add and drop columns, and from 3.53 (April 2026) [set or drop NOT NULL](https://www.sqlite.org/lang_altertable.html). Anything else means a new table, copy, drop, rename, in one transaction and with foreign keys switched off outside it.

- An added column cannot be PRIMARY KEY or UNIQUE, and NOT NULL needs a default.
- One writer at a time. The change blocks other writers for the whole copy.
- EF Core rebuilds the table for most operations, and [some are not supported](https://learn.microsoft.com/en-us/ef/core/providers/sqlite/limitations). Idempotent scripts are not available for SQLite.
- Mobile and desktop: every user has another old version. Test upgrades from each version still in use, not only from the last.

## Other tools, same rules

| Tool | Know before writing |
| --- | --- |
| Flyway, Liquibase | an applied file is checked by checksum: never edit it. PostgreSQL CONCURRENTLY needs the non-transactional setting for that script |
| Prisma | `migrate dev` may reset the development database; production uses `migrate deploy`. A rename is generated as drop plus add: edit the SQL with `--create-only` |
| Django | `AddIndexConcurrently` with `atomic = False`; `RunPython` needs `apps.get_model`, not an import of today's model |
| Rails | `disable_ddl_transaction!` with `algorithm: :concurrently`; [strong_migrations](https://github.com/ankane/strong_migrations) stops unsafe steps |
| Alembic | autogenerate cannot see renames and [misses some changes](https://alembic.sqlalchemy.org/en/latest/autogenerate.html). Read each file |
| Raw SQL for PostgreSQL | [Squawk](https://squawkhq.com/docs/rules) is a dedicated linter, stronger than this plugin's |

Whatever the tool: read the SQL that will run, not the code that generates it.

## Oracle, cloud and distributed engines

This plugin holds no checked rules for them. Open the vendor's page for the exact version and look for three things: does the DDL commit, which lock does it take, does it rewrite. CockroachDB, YugabyteDB and Aurora accept PostgreSQL syntax and do not share its locking or limits.
