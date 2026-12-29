# Recipes: from the dangerous form to the safe one

Each arrow is a **separate release or run**. Between two steps, both application versions work.

## Rename a column

```sql
-- Bad while the old release is running
ALTER TABLE customers RENAME COLUMN name TO full_name;
```

| Step | Database | Application |
| --- | --- | --- |
| 1 | add `full_name`, nullable | release A writes both columns, reads `name` |
| 2 | copy old rows in batches where `full_name IS NULL` | A |
| 3 | check: no row differs | A |
| 4 | | release B writes both, reads `full_name`. For important data, first read both for a while, compare, and log each difference: [Stripe](https://stripe.com/blog/online-migrations) moved its subscriptions this way |
| 5 | make `name` nullable, or give it a default | release C writes only `full_name` |
| 6 | drop `name`, after B can no longer return | C |

The check before step 4:

```sql
SELECT COUNT(*) FROM customers WHERE name IS DISTINCT FROM full_name;   -- expect 0; SQL Server from 2022
```

Two shortcuts, both honest: stop the application for one minute and rename; or rename only the property and keep the column with `HasColumnName("Name")`. The second costs nothing and is often the best answer.

## Add a required column

1. Add it as NULL. For PostgreSQL, or SQL Server Enterprise, a constant default makes this one step, but only when that constant is *true* for old rows.
2. The application writes it for every new row.
3. Fill old rows in batches. Rows with no true answer get an agreed "unknown", not `0` or an empty string by accident.
4. Count NULLs: 0.
5. Add the rule: CHECK or NOT NULL in the two-step form of your engine.

## Change a type, `int` to `bigint`

Same as a rename: new column, dual writes, batches, switch, drop. Then the hard parts: every foreign key column that points to it, identity or sequence ownership, and the client types (`int` in C#, `number` in JavaScript, exact only to 2^53). Start when the largest ID passes half of two billion, not at 95%.

## Narrow a column, or make it stricter

```sql
SELECT COUNT(*) AS too_long, MAX(LEN(Name)) AS longest FROM dbo.Products WHERE LEN(Name) > 100;
```

`LEN` ignores trailing spaces, so use `DATALENGTH(Name) / 2` when they matter. Correct the rows with the owner of the data, let the application enforce the limit first, then change the column.

## Add UNIQUE where duplicates may exist

```sql
SELECT ShopId, Code, COUNT(*) AS n FROM dbo.Products GROUP BY ShopId, Code HAVING COUNT(*) > 1;
```

Merging duplicates is a business decision: which row survives, and where do its children go? See `data-work`. Between the clean-up and the index new duplicates can arrive, so handle the failure of the index build and repeat.

## Split or merge tables

Create the new table; write to both in one transaction; copy; compare counts and sums; read from the new one; stop writing the old one; keep it for an agreed time under a clear name; drop. A view with the old name helps readers during the change, and hides writers you forgot: revoke its writes.

## Drop a column or table

1. Search code, views, procedures, reports, exports, jobs, and people with their own SQL.
2. Release without any use, and drop in the **next** release. GitLab takes [three](https://docs.gitlab.com/development/database/avoiding_downtime_in_migrations/), because running processes remember the column list. In EF, removing the property makes the insert leave the column out, so it must be nullable or have a default.
3. Wait for a full cycle, month-end included. For a table, renaming it for a week finds the forgotten reader and can be undone in a second.
4. Take a copy if the data cannot be recreated. Drop.

## Change a default or a CHECK

A default affects new rows only. An altered CHECK is drop plus add: put both in one transaction, or bad rows enter between them. To allow a new status: widen the constraint first, release code that writes it second. To remove one: the reverse.

## Undo

| Failed at | Do |
| --- | --- |
| Before anything was written | roll the code back; leave the added column |
| Rows already in the new shape | go forward: fix, then continue. Copy new values back first if the old release must run |
| After a drop | restore to another place and copy the missing column across. Measure this time before you need it |

Write this row for your change before running it. "Restore the backup" also loses every order since the backup.

## A story worth remembering

A constant default of `0` was added for `TaxRate` because the tool asked for a value. No error, no alert. Invoices for old products went out with no tax until an accountant noticed at the end of the quarter. *(Composite of common cases, not a cited incident.)* A failed migration is cheap; an invented value is not.
