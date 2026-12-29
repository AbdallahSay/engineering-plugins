# What to look for

Answer each with a file and line, or "not applicable". A "yes, probably" is a "no".

## Migration

- What happens to a row that existed before: NULL, empty, duplicate, too long?
- Does the release now in production still work after it? Does the new one work before it?
- Which statement locks what, for how long, at the real size? Which edition is assumed?
- Is a value invented to satisfy NOT NULL?
- If step 3 of 5 fails, what is the state, and what does the operator do?
- Is anything dropped? Who still reads it: reports, jobs, exports, a second service?
- Was an old migration changed? Is the snapshot consistent?
- Do names of constraints and indexes follow the pattern, so later migrations find them?

## Schema

- For each business rule: which constraint enforces it, and if none, why?
- Tenant in every unique rule and link between tenant tables?
- Money, time, text, codes: right types, same type on both sides of a link?
- Can two columns contradict each other (`IsPaid = 0` with `PaidUtc` set)? Is a copied value kept right by someone?
- What does deleting the parent do? Is that intended for invoices, files and history?
- Every foreign key indexed? Does each index serve a named query?
- What grows without limit, and who removes it?

## Reading

- Is the tenant applied on this path, including raw SQL, exports, background jobs and counts?
- One request: how many queries, how many rows read for how many shown?
- Does each list have a limit, and a unique order?
- Joins to two "many" tables with SUM or COUNT: calculated by hand once?
- `NOT IN` with NULL, INNER JOIN that loses rows, LEFT JOIN turned inner by a condition in WHERE?
- Day boundaries: in whose time zone, and half-open?
- Can a predicate use its index?

## Writing

- Value read, decided on in code, then written? What does a second request do in between?
- All changes of one business action in one transaction? Nothing external inside it?
- Row count of conditional updates checked? What does the user see at 0?
- Does the retry repeat the whole unit, and is an effect such as an email outside it?
- Which columns can the client set? Tenant, price, status, owner among them?
- Bulk statements: audit, soft delete, tokens, cached copies considered?
- Are database errors handled by number and constraint name, or swallowed?

## Tests

- Run on the production engine, with constraints?
- Do they fail when the fix is removed?
- Is there a parallel test for each invariant under competition, and a cross-tenant test for each new write?
- Did the change delete, skip or loosen any test or constraint? Why?

## Operation

- Backup before the change, and a restore known to work?
- Does the application's login own the schema?
- Is there a signal for: long transactions, failed jobs, growth, replica delay?
- Does a new table join the lists for tenant deletion, export, retention and anonymising?

## Two examples of a finding

**Weak**: "Consider adding concurrency control to stock updates."

**Useful**: "High · Two buyers can take the last item. `StockService.cs:41` reads `Stock`, line 44 compares, line 47 saves. A and B both read 1, both save 0, and two orders exist for one item. Fix: `UPDATE … SET Stock = Stock - @q WHERE Id = @id AND Stock >= @q`, and 0 rows means sold out. Verify: eight parallel calls with stock 1 give exactly one success."

**Weak**: "Missing index on CustomerId may hurt performance."

**Useful**: "Medium · Deleting a customer scans `Orders` (4.1 million rows, from the dump) because `FK_Orders_Customers` has no index: `schema.sql:212`. New orders wait during the scan. Fix: `CREATE INDEX IX_Orders_CustomerId …`, ONLINE if the edition allows it. Verify: actual plan of the DELETE on a copy shows a seek."

## Tests to copy

xUnit style, against a real database of the production engine. `NewDb()` opens a new context, as a new request would. Names are examples. Watch each test fail once before trusting it.

### Two requests at the same moment: DB-09, DB-34, DB-36

```csharp
[Fact]
public async Task Two_buyers_cannot_take_the_last_item()
{
    var id = await SeedItemAsync(stock: 1);
    var go = new TaskCompletionSource();
    var buyers = Enumerable.Range(0, 8).Select(async _ =>
    {
        await using var db = NewDb();
        await go.Task;
        return await new StockService(db).TryTakeAsync(id, 1);
    }).ToArray();
    go.SetResult();
    var results = await Task.WhenAll(buyers);

    await using var check = NewDb();
    Assert.Equal(1, results.Count(taken => taken));
    Assert.Equal(0, (await check.Items.SingleAsync(i => i.Id == id)).Stock);
}
```

For DB-09 the eight tasks register the same email: expect one success, seven polite conflicts and one row. If the test passes without the constraint, the tasks did not overlap: raise the number or add a delay between read and write.

### Another tenant's row: DB-11, DB-29

```csharp
[Fact]
public async Task A_tenant_cannot_change_another_tenants_item()
{
    var foreign = await SeedItemAsync(tenant: 2, name: "theirs");
    await using (var db = NewDb(tenant: 1))
        Assert.False(await new ItemService(db).RenameAsync(foreign, "stolen"));

    await using var check = NewDb(tenant: 2);
    Assert.Equal("theirs", (await check.Items.SingleAsync(i => i.Id == foreign)).Name);
}
```

Repeat for create (another tenant's `CategoryId`), delete and any raw SQL path.

### Half the work: DB-31

```csharp
[Fact]
public async Task A_failure_after_the_first_step_leaves_nothing()
{
    await using (var db = NewDb())
        await Assert.ThrowsAnyAsync<Exception>(() => new OrderService(db, failAfterHeader: true).PlaceAsync());

    await using var check = NewDb();
    Assert.False(await check.Orders.AnyAsync());
}
```

Run it with the production options, `EnableRetryOnFailure` included, or it will not notice the transaction that throws.

### Number of queries: DB-26

```csharp
public sealed class QueryCounter : DbCommandInterceptor
{
    private int _count;
    public int Count => _count;

    public override ValueTask<InterceptionResult<DbDataReader>> ReaderExecutingAsync(
        DbCommand command, CommandEventData eventData, InterceptionResult<DbDataReader> result, CancellationToken ct = default)
    {
        Interlocked.Increment(ref _count);
        return base.ReaderExecutingAsync(command, eventData, result, ct);
    }
}
```

Register it with `AddInterceptors`, call the endpoint with 3 rows and with 30, and assert the same count. The method above sees asynchronous reads; override `ReaderExecuting` too if the code reads synchronously.

### A migration that meets old rows: DB-15, DB-16, DB-22

```csharp
[Fact]
public async Task Old_customers_survive_the_new_column()
{
    await using var db = NewEmptyDatabase();
    var migrator = db.GetService<IMigrator>();
    await migrator.MigrateAsync("20260101000000_Before");
    await db.Database.ExecuteSqlRawAsync("INSERT INTO Customers (Name) VALUES (N'أحمد'), (N'')");

    await migrator.MigrateAsync("20260201000000_After");

    var names = await db.Database.SqlQueryRaw<string>("SELECT FullName AS Value FROM Customers ORDER BY Id").ToListAsync();
    Assert.Equal(["أحمد", ""], names);
}
```

Write the old rows in SQL, not through entities: the entities already have the new shape. Include the ugly rows: NULL, empty, duplicate, longest, Arabic.

### Order of pages: DB-27

Insert 25 rows with the same date, read pages of 10 and assert that the three pages hold 25 different IDs. It can pass by luck without a unique order, so treat EF's warning as the control and this as a second net.
