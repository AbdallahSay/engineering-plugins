# Imports and moving from an old system

## Shape

file → **staging table, all text columns** → validation report → checked insert → reconciliation

```sql
CREATE TABLE stg.Products (
  BatchId uniqueidentifier NOT NULL, LineNumber int NOT NULL,
  Code nvarchar(max) NULL, NameAr nvarchar(max) NULL, Price nvarchar(max) NULL, Category nvarchar(max) NULL,
  CONSTRAINT PK_stg_Products PRIMARY KEY (BatchId, LineNumber)
);
```

Text columns accept everything, so a bad value becomes a line in a report instead of an exception at row 48,211. The batch ID lets you repeat or remove one import.

```sql
WITH s AS (
  SELECT *, COUNT(*) OVER (PARTITION BY TRIM(Code)) AS SameCode FROM stg.Products WHERE BatchId = @batch
)
SELECT s.LineNumber, v.Problem
FROM s
CROSS APPLY (VALUES
  (CASE WHEN NULLIF(TRIM(s.Code), N'') IS NULL THEN N'code is missing' END),
  (CASE WHEN TRY_CONVERT(decimal(19,4), s.Price) IS NULL THEN N'price is not a number' END),
  (CASE WHEN LEN(s.NameAr) > 200 THEN N'name is longer than 200' END),
  (CASE WHEN s.SameCode > 1 THEN N'code repeated in the file' END),
  (CASE WHEN NOT EXISTS (SELECT 1 FROM dbo.Categories c WHERE c.ShopId = @shop AND c.Name = TRIM(s.Category)) THEN N'unknown category' END)
) v (Problem)
WHERE v.Problem IS NOT NULL ORDER BY s.LineNumber;
```

`TRY_CONVERT` turns an empty string into 0 for `int` and `money` types, so test for empty first. Decide with the user: reject the whole file, or load the good lines and return the bad ones. Never load half in silence.

## Reading the file

| Trap | Handling |
| --- | --- |
| Encoding | look for a BOM; then try strict UTF-8, which fails on wrong bytes; then Windows-1256 for Arabic. Show three names to the user before loading |
| Excel removed zeros, or wrote `1.23E+11` | the value is lost in that file. Ask for a new export with text columns |
| Dates `03/04/2026` | day or month first? Ask. Parse with one exact format, never with the server's culture. Excel may hand over a serial number |
| Decimals `1.234,50`, Arabic digits `١٢٣٫٥` | convert explicitly, reject anything ambiguous |
| Quotes, commas and line breaks inside a field | a real CSV parser; never `Split(',')`. `BULK INSERT` needs `FORMAT = 'CSV'` (2017 and later) and `CODEPAGE = '65001'` |
| Hidden characters | trim, including non-breaking spaces (U+00A0) and direction marks |
| `=HYPERLINK(…)` and similar | harmless in your table, dangerous when exported again: neutralise at export (`app-security`) |
| Empty or `NULL` or `-` | define what each means for each column |

Read as a stream; a 500 MB file does not belong in memory.

## Fast loading

```csharp
using var bulk = new SqlBulkCopy(connection, SqlBulkCopyOptions.CheckConstraints | SqlBulkCopyOptions.TableLock, transaction)
{
    DestinationTableName = "stg.Products", BatchSize = 5_000, BulkCopyTimeout = 120, EnableStreaming = true,
};
foreach (var name in new[] { "BatchId", "LineNumber", "Code", "NameAr", "Price", "Category" })
    bulk.ColumnMappings.Add(name, name);
await bulk.WriteToServerAsync(reader, ct);
```

- Without mappings, columns are matched by **position**: a changed file order puts prices into names.
- By default [constraints are not checked and triggers do not fire](https://learn.microsoft.com/en-us/dotnet/api/microsoft.data.sqlclient.sqlbulkcopyoptions); constraints are then untrusted. Harmless for staging, wrong for a live table.
- PostgreSQL: [`COPY`](https://www.postgresql.org/docs/current/sql-copy.html) checks constraints and fires triggers. In .NET `BeginBinaryImport`; without `Complete()` nothing is saved. `ON_ERROR ignore` (from 17) skips bad rows: use it only when they are counted and shown.

## From staging to the live tables

- One transaction for each file if it is small enough; otherwise batches with a recorded position.
- The tenant comes from the signed-in user, never from a column in the file.
- Match by a stable outside code with a UNIQUE index on `(ShopId, ExternalCode)`. Matching by name creates doubles.
- Update: does an empty cell mean "clear" or "leave"? Ask. Do not overwrite fields that people edit in the application.
- Rows missing from the file: leave, or deactivate. Never delete because of an incomplete export.
- The same file sent twice must change nothing: store its hash, or rely on the keys.

## Reconcile

| Check | |
| --- | --- |
| Lines in the file = inserted + updated + unchanged + rejected | exact |
| Sum of each amount, for each currency | exact |
| Count for each category, status, month | exact, or explained |
| 20 random records and the 5 strangest, side by side | by a person |

## Moving from an old system

1. Map every old column: target, conversion, or "dropped, because …". Read the real values: `Status` holds 9 values where the manual lists 4.
2. Rehearse the whole move repeatedly, with one command that starts from an empty target. Time it.
3. Keep the old IDs in a map table or an `ExternalCode` column. Questions will come for a year.
4. Passwords: move the hash only if the new system can verify it, and rehash at the next sign-in; otherwise a reset flow (`app-security`).
5. Old times are probably local without a zone, and one hour each year is ambiguous. Decide, and write it down.
6. The switch: stop writes, last difference, reconcile, open. Decide the point of no return beforehand, and how new data would travel back.
7. Leave the old system readable, not writable, for an agreed period.
