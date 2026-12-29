# PostgreSQL

## Find the query

`pg_stat_statements` needs `shared_preload_libraries`, therefore a restart, and `CREATE EXTENSION`.

```sql
SELECT calls, round(total_exec_time) AS total_ms, round(mean_exec_time::numeric, 1) AS mean_ms,
       rows, shared_blks_read, left(query, 120) AS query
FROM pg_stat_statements ORDER BY total_exec_time DESC LIMIT 20;
```

The mean hides outliers: look at `max_exec_time` and `stddev_exec_time`. For a query that is slow only sometimes, use [`auto_explain`](https://www.postgresql.org/docs/current/auto-explain.html) with `log_min_duration`.

## Capture the plan

```sql
EXPLAIN (ANALYZE, BUFFERS, SETTINGS, FORMAT JSON) SELECT …;
```

ANALYZE **executes** the statement. For writes: `BEGIN; EXPLAIN ANALYZE UPDATE …; ROLLBACK;` on a copy, because locks and triggers are real. From 18 BUFFERS is included automatically; from 19 there is an `IO` option.

To see what a prepared statement gets, use the real path: PostgreSQL plans the first five executions for their values and may then switch to a [generic plan](https://www.postgresql.org/docs/current/sql-prepare.html). `EXPLAIN (GENERIC_PLAN)` (from 16) shows it. If the generic plan is the bad one: `SET plan_cache_mode = force_custom_plan` for that session or role.

## Read it

| Sign | Meaning | Do |
| --- | --- | --- |
| `rows=` far from actual | statistics | `ANALYZE`; a higher statistics target; `CREATE STATISTICS` for columns that depend on each other |
| `loops=90000` | time and rows are averages **for each loop** | multiply before judging |
| Rows Removed by Filter, large | read and thrown away | index on the filter |
| Seq Scan | right for a small table or a large share of rows | an index only if few rows remain |
| Bitmap heap scan, `lossy` | `work_mem` too small for the bitmap | raise it for this query |
| `Sort Method: external merge` | sorted on disk | index in that order, or `work_mem` for this session |
| `Heap Fetches` high in an Index Only Scan | visibility map is old | VACUUM the table |
| Nested loop over many rows | low estimate. Normal with several joins: in [one study](https://www.vldb.org/pvldb/vol9/p204-leis.pdf) (2015) 16% of PostgreSQL's estimates after one join, and 52% after three, were wrong by 10× or more | fix the estimate, not `enable_nestloop` |
| Planning longer than execution | many partitions or joins | prepared statements; fewer partitions |

`work_mem` is for each sort or hash in each connection and worker. 200 connections with 256 MB each can take the server down. Raise it in a session or role, not for all.

## Indexes

- Equality first, then range or sort. A B-tree is read backwards too; mixed directions need `(a, b DESC)`.
- `LIKE 'abc%'` uses a B-tree only with the C collation or `text_pattern_ops`. `ILIKE` and `'%abc%'`: `pg_trgm` with GIN.
- `lower(email)` needs an index on `lower(email)`, and `ANALYZE` afterwards.
- JSONB: GIN with `jsonb_path_ops` for `@>`; an expression index for one path.
- Very large, naturally ordered tables (events by time): BRIN is tiny, and good only while the physical order holds.
- `INCLUDE` for index-only scans, on tables that are vacuumed often.
- From 18, a skip scan can use `(a, b)` for a condition on `b` when `a` has few distinct values. Welcome, not a design.
- An update that touches an indexed column cannot be a HOT update. An index on `last_seen` or `status` makes each change more expensive.

```sql
SELECT relname, indexrelname, idx_scan, last_idx_scan, pg_size_pretty(pg_relation_size(indexrelid))
FROM pg_stat_user_indexes ORDER BY idx_scan, pg_relation_size(indexrelid) DESC;
```

Check each replica as well: reading there is counted there. Never drop an index of a constraint for being unread.

## Dead rows and bloat

An UPDATE writes a new version. Autovacuum starts after about [20% of the table](https://www.postgresql.org/docs/current/runtime-config-vacuum.html) has changed, which is far too late for 100 million rows:

```sql
ALTER TABLE orders SET (autovacuum_vacuum_scale_factor = 0.01, autovacuum_analyze_scale_factor = 0.01);
```

If dead rows stay after VACUUM, something holds an old snapshot: a session "idle in transaction", a forgotten replication slot, a prepared transaction, or a long query on a standby with feedback on. Remove that cause; `VACUUM FULL` only hides it and locks the table.

After a restore, a bulk load, or for a partitioned parent table: `ANALYZE` by hand.

## Connections and settings

- Each connection is a process. A pool in the application, or PgBouncer, with tens of connections and not thousands. In PgBouncer's transaction mode, session settings and session advisory locks do not carry over; use `SET LOCAL`.
- `random_page_cost` of 4 assumes spinning disks; 1.1 is a usual value on SSD (professional habit).
- `shared_buffers` around a quarter of memory is the [documented starting point](https://www.postgresql.org/docs/current/runtime-config-resource.html).
- JIT is off by default from 19. Before that, short queries with a high cost estimate can lose time to it: look for JIT in the plan.
- Change one setting at a time, with a measurement.
