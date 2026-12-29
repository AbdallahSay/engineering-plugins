# Correcting and deleting

## The frame for every correction

```sql
-- SQL Server. Ticket 1234: orders of shop 7 on 4 May have the wrong branch
SET XACT_ABORT ON;
DECLARE @expected int = 318, @saved int, @changed int;
BEGIN TRANSACTION;

SELECT o.Id, o.ShopId, o.BranchId AS OldBranchId, SYSUTCDATETIME() AS SavedUtc
INTO dbo.fix_1234_orders
FROM dbo.Orders o WITH (UPDLOCK, HOLDLOCK)
WHERE o.ShopId = 7 AND o.BranchId = 2 AND o.CreatedUtc >= '20260503 21:00' AND o.CreatedUtc < '20260504 21:00';
SET @saved = @@ROWCOUNT;

UPDATE o SET BranchId = 3 FROM dbo.Orders o JOIN dbo.fix_1234_orders f ON f.Id = o.Id AND f.ShopId = o.ShopId;
SET @changed = @@ROWCOUNT;

IF @saved <> @expected OR @changed <> @expected
BEGIN
  ROLLBACK;
  THROW 50001, 'Row count differs from the expected number. Nothing was changed.', 1;
END;
COMMIT;
```

- Save first, then change exactly the saved rows. Selecting and updating with two separate conditions can hit different rows.
- The expected number comes from a SELECT made earlier and agreed with the owner of the data, not from this run.
- The undo: `UPDATE o SET BranchId = f.OldBranchId … WHERE o.BranchId = 3`. The last condition protects rows that somebody has changed since.
- `SELECT … INTO` copies no indexes; add a key for more than a few thousand rows. Give the table a name with the ticket and a date for its removal: it may hold personal data.
- PostgreSQL: do both steps in one REPEATABLE READ transaction, so a row changed in between raises an error instead of slipping through. From 18, RETURNING can give `old.` and `new.` values.
- More rows than fit in one short transaction: save all first, then update in batches from the saved table.

In a query tool, `BEGIN TRANSACTION` typed by hand and forgotten blocks everybody. Run the script as a whole, with its own end.

## Before a write, always

| Question | Why |
| --- | --- |
| Which server and database is this? | print it in the output |
| Does a trigger, job or outbox react? | 318 customers may receive a message |
| Is a cached copy or search index fed from here? | it will show the old value |
| Do reports for a closed month change? | the accountant must agree; often a new correcting entry is right, not an UPDATE |
| Is it money, stock or audit? | add a reversing entry; do not rewrite history (`payments`) |

## Duplicates

The well-known `ROW_NUMBER() … DELETE WHERE rn > 1` is only right when nothing refers to the rows.

1. **Define "same"**: a normalised phone? an email without case? Print samples of near matches. A family shares a phone.
2. **Choose the survivor** by a rule: most complete, oldest, or last active. Save the pairs:

```sql
SELECT Id AS DropId, FIRST_VALUE(Id) OVER (PARTITION BY ShopId, PhoneNorm ORDER BY CreatedUtc, Id) AS KeepId
INTO dbo.fix_1240_map
FROM dbo.Customers WHERE PhoneNorm IS NOT NULL;
DELETE FROM dbo.fix_1240_map WHERE DropId = KeepId;
```

3. **Find every reference.** Foreign keys from `sys.foreign_keys`, and columns with the same name that have none.
4. **Move the children.** Where the child has its own unique rule (one favourite for each customer and product), moving can collide: remove the double one first.
5. **Merge the values** that only the dropped row has: email, notes, consent. For consent, the stricter answer wins.
6. Delete the rest, in the same transaction. Keep the map: links and exports still hold the old IDs, and a redirect or lookup can use it.
7. **Add the unique index**, or start again in a month.

## Deleting much

- Is it deletion or archiving? Who needs the rows, and for how long does the law require them?
- Children first, in batches, by key. Cascades on a million rows are one giant transaction.
- More than half of the table: copy what stays into a new table and swap, in a planned window.
- `TRUNCATE` does not fire DELETE triggers, and it is refused when a foreign key points to the table. With `CASCADE` on PostgreSQL it empties those tables too.
- Personal data requests: list every table, the exports, logs and backups with their retention period. Anonymising often keeps invoices valid.

## Text repair

| Seen | Cause | Repairable |
| --- | --- | --- |
| `????` | saved through a type or literal without Unicode | **no**, only from the source or a backup |
| `Ø£Ø­Ù…Ø¯` | UTF-8 bytes read as Windows-1252 | usually, by reversing the two steps, once |
| `ÃÍãÏ` | Windows-1256 read as 1252 | usually, in the same way |
| Letters look right but search fails | presentation forms, hidden marks, Farsi letters | normalise (`design/references/arabic-text.md`) |

Repair only rows that match the pattern, try on a copy, and stop applying it when a second run would break good text.
