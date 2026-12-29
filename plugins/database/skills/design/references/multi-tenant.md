# Several customers in one system

Threats and access control belong to `app-security`. This is the data layout.

## Choosing

| | Shared tables | Schema for each tenant | Database for each tenant |
| --- | --- | --- | --- |
| Fits | many small tenants | rarely the best of both | few large, or contracts that demand separation |
| Migration | once | once for each tenant, can stop halfway | the same, across databases |
| Restore one tenant | hard: copy rows out of a restored copy | hard | easy |
| Noisy neighbour | shared by all | shared by all | separate limits possible |
| Report across tenants | one query | generated SQL | a pipeline |
| A forgotten filter | shows another tenant's data | mostly prevented | mostly prevented |

Start with shared tables unless a contract, a law or one giant customer says otherwise, and keep the door open: a tenant column in every tenant table makes a later move of one customer possible. The [SaaS tenancy patterns](https://learn.microsoft.com/en-us/azure/azure-sql/database/saas-tenancy-app-design-patterns) page compares the options in depth.

## Shared tables: let the keys carry the tenant

```sql
-- Bad: the database accepts a product of shop 1 in a category of shop 2
CREATE TABLE Products (Id bigint PRIMARY KEY, ShopId int NOT NULL,
  CategoryId bigint NOT NULL REFERENCES Categories (Id), Slug nvarchar(100) UNIQUE);
```

```sql
-- Good
CREATE TABLE dbo.Categories (
  ShopId int NOT NULL, Id bigint IDENTITY NOT NULL, Name nvarchar(100) NOT NULL,
  CONSTRAINT PK_Categories PRIMARY KEY (ShopId, Id)
);
CREATE TABLE dbo.Products (
  ShopId int NOT NULL, Id bigint IDENTITY NOT NULL, CategoryId bigint NOT NULL, Slug nvarchar(100) NOT NULL,
  CONSTRAINT PK_Products PRIMARY KEY (ShopId, Id),
  CONSTRAINT FK_Products_Categories FOREIGN KEY (ShopId, CategoryId) REFERENCES dbo.Categories (ShopId, Id),
  CONSTRAINT UX_Products_Slug UNIQUE (ShopId, Slug)
);
CREATE INDEX IX_Products_Category ON dbo.Products (ShopId, CategoryId);
```

The same in EF Core, keeping `Id` as the key and adding an alternate key for the link:

```csharp
protected override void OnModelCreating(ModelBuilder builder)
{
    builder.Entity<Category>().HasAlternateKey(c => new { c.ShopId, c.Id });
    builder.Entity<Product>(p =>
    {
        p.HasOne(x => x.Category).WithMany()
            .HasForeignKey(x => new { x.ShopId, x.CategoryId })
            .HasPrincipalKey(c => new { c.ShopId, c.Id })
            .OnDelete(DeleteBehavior.Restrict);
        p.HasIndex(x => new { x.ShopId, x.Slug }).IsUnique();
    });
}
```

- Every tenant table carries the tenant column, grandchildren included. Deriving it through joins makes each check slower and each mistake easier.
- Put the tenant first in most indexes: every query has it as an equality, and rows of one tenant lie together. An index for a platform-wide job is the exception.
- The tenant comes from the signed-in user's membership on the server. Never from the request body, and never changeable on an existing row.
- Shared reference data (countries, plans) has no tenant column. Do not use `TenantId NULL` for "everybody": each query then needs an OR, and one forgotten half leaks or hides rows.
- A user who works for two shops is a membership table, not a `ShopId` on the user.

## Layers, from weak to strong

1. **Query filter in the ORM.** Convenient for reads. It does not guard inserts, attached entities or raw SQL (DB-29).
2. **Composite keys.** The database refuses cross-tenant links whoever writes.
3. **Row-level security.** The database refuses the rows themselves.
4. **Separate databases or logins.**

Use 1 and 2 always. Add 3 when a leak would end the business, or when people query the database directly.

## Row-level security, exactly

PostgreSQL:

```sql
ALTER TABLE products ENABLE ROW LEVEL SECURITY;
ALTER TABLE products FORCE ROW LEVEL SECURITY;
CREATE POLICY tenant_only ON products
  USING (shop_id = current_setting('app.shop_id')::int)
  WITH CHECK (shop_id = current_setting('app.shop_id')::int);
-- in each transaction, with a parameter:
SELECT set_config('app.shop_id', $1, true);
```

- The owner bypasses policies without `FORCE`; superusers and `BYPASSRLS` roles [always do](https://www.postgresql.org/docs/current/ddl-rowsecurity.html). The application needs its own role.
- `true` limits the setting to the transaction. With a session setting, a pooled connection hands one tenant's identity to the next request.
- Foreign key and unique checks ignore policies, so an error can reveal that a value exists. Composite uniqueness closes most of that.

SQL Server uses a predicate function and a security policy. Set the tenant with [`sp_set_session_context … @read_only = 1`](https://learn.microsoft.com/en-us/sql/relational-databases/system-stored-procedures/sp-set-session-context-transact-sql) each time a connection is opened, since the pool resets it. Add a FILTER predicate for reads and BLOCK predicates for writes: FILTER alone lets a tenant insert rows for another. Tables under a policy [cannot back an indexed view](https://learn.microsoft.com/en-us/sql/relational-databases/security/row-level-security).

Index the tenant column, and measure: the predicate is added to every query.

## Size and fairness

- One tenant can be a thousand times larger than the median. Test plans with both; parameter sensitivity (`tune`) is the normal state here.
- Limits (rows, files, requests) belong in the design, before the first large customer.
- Deleting a tenant: by list of tables in dependency order, in batches, with a retention period first. A new table must join that list, so test it: create a tenant, fill every table, delete, and expect zero rows with that tenant in any table.
- Exporting or moving one tenant uses the same list. UUID or tenant-composite keys avoid collisions in the target.

## Checks

`node "${CLAUDE_PLUGIN_ROOT}/scripts/lint-schema.mjs" --tenant ShopId schema.sql`, the cross-tenant tests in `skills/review/references/checks.md`, and this for data that already exists:

```sql
SELECT COUNT(*) FROM Products p JOIN Categories c ON c.Id = p.CategoryId WHERE c.ShopId <> p.ShopId;
```
