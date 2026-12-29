# Queries

Results marked *run* were produced with EF Core 10.0.14 and the SQL Server provider. Your version may differ: look at your own SQL.

## The normal shape

```csharp
// Bad: every order of the shop, all columns, all lines, then memory
var orders = (await db.Orders.Include(o => o.Lines).ToListAsync(ct))
    .Where(o => o.Status == OrderStatus.Paid).OrderBy(o => o.CreatedUtc).Take(20);
```

```csharp
var page = await db.Orders
    .Where(o => o.Status == OrderStatus.Paid)
    .OrderByDescending(o => o.CreatedUtc).ThenByDescending(o => o.Id)
    .Take(20)
    .Select(o => new OrderRow(o.Id, o.CreatedUtc, o.Customer.Name, o.Lines.Count, o.Lines.Sum(l => l.Qty * l.UnitPrice)))
    .ToListAsync(ct);
```

A projection to a DTO is never tracked, loads no unused columns, and needs no `Include` (EF ignores Include there). Use `AsNoTracking()` when you do return entities for reading.

## Paging

```csharp
// The next page after the last row the client saw
var next = await db.Orders
    .Where(o => o.CreatedUtc < lastCreated || (o.CreatedUtc == lastCreated && o.Id < lastId))
    .OrderByDescending(o => o.CreatedUtc).ThenByDescending(o => o.Id)
    .Take(20).ToListAsync(ct);
```

Skip/Take reads all it skips and shifts when rows arrive, but allows "page 7". Use it for admin lists of modest size, with a maximum page size and a unique last sort column. Counting the total is often the slowest part: ask whether the screen needs it.

## Related data

- Two collections in one `Include` query multiply: 10 lines × 20 events = 200 rows for one order. EF warns with `MultipleCollectionIncludeWarning`.
- `AsSplitQuery()` sends one query for each collection. The queries see different moments unless a snapshot transaction surrounds them, and Skip/Take needs a unique order or rows are [matched wrongly](https://learn.microsoft.com/en-us/ef/core/querying/single-split-queries) in versions before 10.
- Lazy loading hides queries in property reads, also inside serializers and mappers. Prefer to keep it off.
- `Include(o => o.Lines.Where(l => !l.Cancelled))` filters the children. In a tracked context, lines already loaded still appear.

## What translates to a bad plan

| LINQ | SQL (*run*) | Better |
| --- | --- | --- |
| `o.CreatedUtc.Date == day` | `CONVERT(date, …) = @day` | `>= day && < day.AddDays(1)` |
| `u.Email.ToLower() == x` | `LOWER(…) = @x`: no index seek | column collation, or a normalised column |
| `Name.Contains(x)` | `LIKE '%x%'`: scan | full-text, trigram, or accept it for a small tenant |
| `i.Note != x` | adds `OR Note IS NULL` | make the column required if it is |
| `x == null \|\| i.Name == x` | only the branch that applies: EF knows the parameter's value | fine as it is |
| `ids.Contains(i.Id)` | see below | |
| Converting an enum or type in `Where` | may convert the column | compare in the stored type |

EF throws when it cannot translate a `Where`. It evaluates the **last** `Select` on the client without a word: a C# method there may pull whole entities.

## Lists of IDs

- Up to version 7: constants in the SQL, so a new plan for each list.
- 8 and 9 on SQL Server: one JSON parameter with OPENJSON. Needs compatibility level 130.
- From 10: one parameter for each value, padded to a few sizes (8 IDs gave 10 parameters, *run*). Control it for one query with `EF.Constant` or `EF.Parameter`, or for the context with `UseParameterizedCollectionMode`.
- SQL Server allows 2,100 parameters. For thousands of IDs, join a table (temporary, or a table-valued parameter), or ask why the client holds them.

## Raw SQL

```csharp
var term = "%" + input + "%";
var hits = await db.Products
    .FromSql($"SELECT * FROM Products WHERE NameSearch LIKE {term}")
    .OrderBy(p => p.Id).Take(20).ToListAsync(ct);

var totals = await db.Database
    .SqlQuery<DailyTotal>($"SELECT CAST(CreatedUtc AS date) AS Day, SUM(Total) AS Total FROM Orders WHERE ShopId = {shopId} GROUP BY CAST(CreatedUtc AS date)")
    .ToListAsync(ct);
```

- The interpolated values become parameters. `FromSqlRaw` with a built string is injection; see `app-security`.
- Query filters apply to `FromSql` on a DbSet, and **not** to `Database.SqlQuery` (*run*). Write the tenant yourself.
- `SELECT *` is right in `FromSql` for an entity: every mapped column must come back.

## Tracking and time

- A tracked query returns the instance already in memory, with its old values, even though the SQL read new ones. Use a new context, `AsNoTracking`, or `ReloadAsync`.
- Async and `nvarchar(max)` columns in SqlClient have been slow for large values. Leave big columns out of lists.
- Stream with `AsAsyncEnumerable` for exports, without tracking. The connection stays busy meanwhile.
- `CountAsync() > 0` reads all; `AnyAsync` stops at the first row.
- Compiled queries and context pooling help only once the query itself is good. A pooled context keeps your own fields between requests: reset the tenant.

## See the SQL

```csharp
options.LogTo(Console.WriteLine, [DbLoggerCategory.Database.Command.Name], LogLevel.Information);
var sql = db.Orders.Where(o => o.Id == id).ToQueryString();
```

`EnableSensitiveDataLogging` prints customer data: development only. `TagWith("orders list")` puts a comment in the SQL, so that a slow query in the database leads back to the code.
