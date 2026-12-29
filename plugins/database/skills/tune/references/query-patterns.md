# Query patterns that cannot be fast, and their fix

| Written | Problem | Write |
| --- | --- | --- |
| `WHERE YEAR(CreatedUtc) = 2026` | function hides the column | `>= '20260101' AND < '20270101'` |
| `WHERE CreatedUtc <= '2026-12-31'` | loses the last day after midnight; `BETWEEN` does too | half-open range, as above |
| `WHERE Code = 123` on a text column | converts the column | `= '123'` |
| `WHERE Name LIKE '%ali%'` | reads all | full-text or trigram index; prefix search |
| `WHERE A = 1 OR B = 2` | rarely uses both indexes | `UNION` of two queries, if each has an index |
| `NOT IN (SELECT x …)` | wrong with NULL, and slow | `NOT EXISTS` |
| `SELECT DISTINCT` over a join | hides a multiplied join | `EXISTS`, or aggregate first |
| `COUNT(*) > 0` | counts everything | `EXISTS` |
| `ORDER BY NEWID()`, `random()` | sorts the table | random key and a range seek |
| `OFFSET 100000` | reads all it skips | keyset paging |
| Scalar function for each row | runs row by row | inline the expression, or a table function |
| `ORDER BY CASE WHEN @sort …` | no index fits | one statement for each allowed sort |

## Join multiplication

```sql
-- Wrong: an order with 3 lines and 2 payments counts each payment three times
SELECT o.Id, SUM(l.Total) AS Lines, SUM(p.Amount) AS Paid
FROM Orders o JOIN OrderLines l ON l.OrderId = o.Id JOIN Payments p ON p.OrderId = o.Id GROUP BY o.Id;
```

```sql
SELECT o.Id, l.Total, COALESCE(p.Paid, 0) AS Paid
FROM Orders o
JOIN (SELECT OrderId, SUM(Total) AS Total FROM OrderLines GROUP BY OrderId) l ON l.OrderId = o.Id
LEFT JOIN (SELECT OrderId, SUM(Amount) AS Paid FROM Payments GROUP BY OrderId) p ON p.OrderId = o.Id;
```

No plan shows this error; the numbers are only too high. Check every report against one order calculated by hand. The filter for one customer must reach both inner queries, or each groups the whole table: compare the plan.

## Latest row for each parent

```sql
SELECT s.Id, x.Status, x.AtUtc
FROM Shipments s
OUTER APPLY (SELECT TOP (1) e.Status, e.AtUtc FROM ShipmentEvents e
             WHERE e.ShipmentId = s.Id ORDER BY e.AtUtc DESC, e.Id DESC) x;
```

PostgreSQL: `LEFT JOIN LATERAL (… LIMIT 1) x ON true`. With an index on `(ShipmentId, AtUtc DESC, Id DESC)` this is a short seek for each parent. `ROW_NUMBER()` over everything is better when you need most parents.

## Reports against live tables

1. Is the exact, current number needed? Often yesterday's is fine: a summary table filled at night.
2. A month's sum over a covering index is frequently enough.
3. SQL Server: a nonclustered columnstore index on a large table, at a cost to writes.
4. A readable replica. Its data is slightly old, and long queries there conflict with replay on PostgreSQL.
5. An indexed or materialised view: automatic but costly to writes on SQL Server; refreshed by hand on PostgreSQL (`REFRESH … CONCURRENTLY` needs a unique index).

"Days" belong to a time zone. A daily total in Cairo groups by local date, so convert before grouping, and let the range filter stay on the UTC column.

## Writes

- Many single inserts: one statement with several rows, or bulk copy, in one transaction.
- A counter updated by all: `concurrency`.
- Deleting old rows: in batches (`migrate/references/backfill.md` has the loop), or by dropping a partition.
- Each index on the table is one more write. Listing them is part of "why is the insert slow".

## Test data that tells the truth

Same number of rows as production in two years, one tenant with a large share, realistic NULLs and statuses, dates spread and concentrated on today. Uniform random data hides exactly the problem you are looking for. Production data itself holds personal information: mask it or generate instead.

```sql
-- PostgreSQL: a million orders, half of them for one shop
INSERT INTO orders (shop_id, status, total, created_at)
SELECT CASE WHEN random() < 0.5 THEN 1 ELSE 1 + floor(random() * 999)::int END,
       CASE WHEN random() < 0.98 THEN 'done' ELSE 'open' END,
       round((random() * 1000)::numeric, 2), now() - random() * interval '700 days'
FROM generate_series(1, 1000000);
ANALYZE orders;
```

SQL Server 2022 and later have `GENERATE_SERIES` too. Before that, cross join a system view with itself.
