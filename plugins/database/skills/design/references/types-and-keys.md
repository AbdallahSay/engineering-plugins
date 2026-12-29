# Types and keys

## Types

| Value | SQL Server | PostgreSQL | Trap |
| --- | --- | --- | --- |
| Money | `decimal(19,4)`, or `decimal(18,2)` if nothing smaller is ever stored | `numeric(19,4)` | [`money` loses digits](https://learn.microsoft.com/en-us/sql/t-sql/data-types/money-and-smallmoney-transact-sql) when multiplied and divided; PostgreSQL `money` [follows the server locale](https://www.postgresql.org/docs/current/datatype-money.html). Add a currency column. KWD, BHD, OMR and JOD have three decimals |
| Rate, percent | `decimal(9,6)` | `numeric(9,6)` | Decide whether 14% is 14 or 0.14, and put it in the name |
| Moment something happened | `datetime2(3)` in UTC, or `datetimeoffset` | `timestamptz` | `timestamptz` stores UTC and [forgets the original zone](https://www.postgresql.org/docs/current/datatype-datetime.html); `datetimeoffset` stores an offset, not a zone |
| Future appointment | local `datetime2` + zone name (`Africa/Cairo`) + computed UTC | `timestamp` + zone name + `timestamptz` | Governments change clock rules. The local time and the zone are the truth, UTC is [recomputed](https://codeblog.jonskeet.uk/2019/03/27/storing-utc-is-not-a-silver-bullet/). A UTC-only appointment moves by an hour |
| Date without time | `date` | `date` | A birthday stored as a moment changes day in another zone |
| Name, text | `nvarchar(n)` | `text`, with a CHECK on length | See `arabic-text.md` |
| Phone, national ID, postcode, code | text | text | A number loses leading zeros |
| Yes or no | `bit` | `boolean` | Three nullable flags that exclude each other are one status column |
| Status | `tinyint` or a short code, with a CHECK or lookup table | the same, or an enum | PostgreSQL enum values are easy to add and [cannot be removed](https://www.postgresql.org/docs/current/datatype-enum.html) |
| File | a key to object storage | the same | Files in rows grow every backup |

`nvarchar(max)` and `text` for everything hides missing decisions: no index key, larger memory grants on SQL Server, and no limit on what a client can send.

## Primary key

| Need | Choose |
| --- | --- |
| Ordinary table, one database | `bigint` identity: narrow, ordered. Use `int` only when the count is bounded; two billion is reached by event tables |
| IDs created outside the database, merges, public URLs | UUID that sorts by time: EF's SQL Server provider makes sequential ones on the client; PostgreSQL has [`uuidv7()`](https://www.postgresql.org/docs/current/functions-uuid.html) from 18 |
| Public address of a row | a separate random or named column, UNIQUE. A sequential ID tells outsiders how many orders you have. It is never the permission check |
| Join table | composite key of both sides, plus an index in the other direction |

- Random UUIDs (`NEWID()`, v4) as the clustered key split pages across the whole table. In SQL Server keep the primary key nonclustered and cluster on an ordered column, or use sequential values.
- .NET's `Guid.CreateVersion7()` sorts well in PostgreSQL. SQL Server [compares the bytes of `uniqueidentifier` in another order](https://learn.microsoft.com/en-us/dotnet/framework/data/adonet/sql/comparing-guid-and-uniqueidentifier-values), so it does not stay in time order there.
- Identity values have gaps after rollback and restart. A legal sequence without gaps, such as invoice numbers, needs its own counter row updated in the same transaction. It serialises the writers, so keep one for each tenant and series.
- A natural key (email, tax number) changes and is retyped. Keep it UNIQUE, not primary.
- Both sides of a foreign key have the same type, length and collation.
- In SQL Server the clustered key is copied into every nonclustered index. A wide one is paid for many times.

## NULL

NULL means "not known" or "does not apply". Decide which, for each column. `Price <> 5` skips rows with NULL, `NOT IN (subquery)` returns nothing if the subquery holds one NULL, and a CHECK [passes when the result is unknown](https://www.postgresql.org/docs/current/ddl-constraints.html). Prefer NOT NULL, and `NOT EXISTS` over `NOT IN`: PostgreSQL cannot turn `NOT IN` into an anti-join, and past a certain size it becomes [slower by orders of magnitude](https://wiki.postgresql.org/wiki/Don%27t_Do_This).

## Example: from the first idea to a table that holds

```sql
-- Bad: everything is possible, including nonsense
CREATE TABLE Products (Id uniqueidentifier DEFAULT NEWID() PRIMARY KEY, ShopId int, Name varchar(50),
  Price float, Barcode nvarchar(max), CreatedAt datetime DEFAULT GETDATE());
```

```sql
-- Good (SQL Server)
CREATE TABLE dbo.Products (
  ShopId     int            NOT NULL,
  Id         bigint         IDENTITY NOT NULL,
  NameAr     nvarchar(200)  NOT NULL,
  NameEn     nvarchar(200)  NULL,
  Price      decimal(19,4)  NOT NULL,
  Currency   char(3)        NOT NULL,
  Barcode    nvarchar(32)   NULL,
  CreatedUtc datetime2(3)   NOT NULL CONSTRAINT DF_Products_CreatedUtc DEFAULT SYSUTCDATETIME(),
  RowVer     rowversion     NOT NULL,
  CONSTRAINT PK_Products PRIMARY KEY (ShopId, Id),
  CONSTRAINT FK_Products_Shops FOREIGN KEY (ShopId) REFERENCES dbo.Shops (Id),
  CONSTRAINT CK_Products_Price CHECK (Price >= 0),
  CONSTRAINT CK_Products_NameAr CHECK (LEN(NameAr) > 0)
);
CREATE UNIQUE INDEX UX_Products_Barcode ON dbo.Products (ShopId, Barcode) WHERE Barcode IS NOT NULL;
```

Name every constraint. Generated names differ between environments, and a later migration cannot drop them simply.
