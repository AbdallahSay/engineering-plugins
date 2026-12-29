# SQL Server

## Find the query

Query Store is on by default for databases created on 2022 or later, not for restored older ones: `ALTER DATABASE CURRENT SET QUERY_STORE = ON (OPERATION_MODE = READ_WRITE);`

```sql
SELECT TOP (20) q.query_id, p.plan_id, SUM(rs.count_executions) AS runs,
  SUM(rs.avg_duration * rs.count_executions) / 1000 AS total_ms,
  SUM(rs.avg_logical_io_reads * rs.count_executions) AS reads,
  LEFT(MAX(t.query_sql_text), 200) AS sql_text
FROM sys.query_store_runtime_stats rs
JOIN sys.query_store_runtime_stats_interval i ON i.runtime_stats_interval_id = rs.runtime_stats_interval_id
JOIN sys.query_store_plan p ON p.plan_id = rs.plan_id
JOIN sys.query_store_query q ON q.query_id = p.query_id
JOIN sys.query_store_query_text t ON t.query_text_id = q.query_text_id
WHERE i.start_time > DATEADD(HOUR, -24, SYSUTCDATETIME())
GROUP BY q.query_id, p.plan_id ORDER BY total_ms DESC;
```

Two plans for one `query_id` with very different averages is the sign of parameter sensitivity or a changed plan. What a query waited for: `sys.query_store_wait_stats`.

## Capture the plan

`SET STATISTICS IO, TIME ON;` and "Include Actual Execution Plan", saved as `.sqlplan`. Running now: `sys.dm_exec_query_stats` for finished, `sys.dm_exec_requests` with `sys.dm_exec_query_plan` for active queries.

A query that is fast in Management Studio and slow in the application usually has another plan, because the session options differ (`ARITHABORT`) and the values were compiled at another time. Compare plans before blaming the application. Do not add `SET ARITHABORT ON` as the cure: it only gives you a new plan. Erland Sommarskog's article in the `learn` library explains it fully.

## Read it

| Sign | Meaning | Do |
| --- | --- | --- |
| Actual rows 10× or more from the estimate | statistics, a table variable, a function, correlated columns | fix that first; the rest follows |
| Key lookup × many | index lacks columns | INCLUDE them, or select fewer |
| Scan, few rows kept | no usable index, or the predicate cannot seek | `query-patterns.md` |
| `CONVERT_IMPLICIT` with "Seek Plan" | parameter type differs from the column | match it: `varchar` column with an `nvarchar` parameter is the usual one. In EF: `IsUnicode(false)` |
| Sort or hash spill | memory grant too small, from a low estimate | fix the estimate; an index in the needed order |
| Thick arrow, then `TOP` | reads all to return a few | index that matches filter and order |
| Residual predicate on a seek | the key's order is wrong | equality columns first |

The cost percentages are estimates, in an actual plan too. Use the times on the operators. In row mode they include the children; in batch mode they do not.

## Parameter sensitivity

One plan is cached for the first value. Good for the small tenant, terrible for the big one.

1. A better index often makes one plan good for all.
2. SQL Server 2022 at level 160 keeps [several plans](https://learn.microsoft.com/en-us/sql/relational-databases/performance/parameter-sensitive-plan-optimization) for some equality predicates; 2025 at level 170 handles more, and optional parameters as well. [Tests by Erland Sommarskog](https://www.sommarskog.se/dyn-search.html) found that dependable for one optional parameter only.
3. `OPTION (RECOMPILE)` for a heavy, infrequent query. It costs CPU each time.
4. `OPTIMIZE FOR (@p = …)` when one value should decide. `OPTIMIZE FOR UNKNOWN` gives an average plan, which may suit nobody.
5. Forcing a plan in Query Store: first aid. Write down why, and remove it after the real fix.

Optional filters in one statement (`@name IS NULL OR Name = @name`) are the same problem. EF removes the branches that do not apply; handwritten procedures need `OPTION (RECOMPILE)` when they run seldom, or dynamic SQL with parameters when they run often, where compiling each time costs too much.

## Statistics

Automatic updates wait for a share of the rows to change, so a new day at the end of a large table is unknown for a while. Update after large loads: `UPDATE STATISTICS dbo.Orders WITH FULLSCAN;` in a quiet hour. Updating also recompiles plans: if performance changes after it, the cause may be the new plan and not the statistics.

Table variables: estimated properly from level 150. Before that, use a temporary table for more than a few hundred rows.

## Indexes in use

```sql
SELECT OBJECT_NAME(i.object_id) AS tbl, i.name, i.is_unique, s.user_seeks, s.user_scans, s.user_lookups, s.user_updates
FROM sys.indexes i
LEFT JOIN sys.dm_db_index_usage_stats s ON s.object_id = i.object_id AND s.index_id = i.index_id AND s.database_id = DB_ID()
WHERE OBJECTPROPERTY(i.object_id, 'IsUserTable') = 1 AND i.index_id > 1 ORDER BY s.user_updates DESC;
```

Counters restart with the server and do not see readable replicas.

Fragmentation is rarely the cause of a slow query on SSD. Rebuilding helps mostly because it updates statistics with a full scan: do that alone, it is far cheaper. Page density (`avg_page_space_used_in_percent`) matters more than the order of pages.

## Settings worth checking once

- Compatibility level: after an upgrade it stays old. Raise it with Query Store recording, so that a worse plan can be found and forced back.
- `max server memory` set, and `cost threshold for parallelism` above its default of 5 on servers with mixed work: 50 is a common starting point (professional habit, not a rule). MAXDOP according to the setup's advice.
- tempdb with several equal files.
- Read committed snapshot for web applications (`concurrency`).
