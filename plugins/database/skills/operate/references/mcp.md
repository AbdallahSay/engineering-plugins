# AI tools on a database: MCP servers and logins

This plugin installs **no** MCP server, and all of its skills work without one: paste a schema, a plan or a query result. Check each product again before installing; this area changes monthly. Checked December 2026.

## Decide

| Need | Enough |
| --- | --- |
| Design or review a schema | a schema-only dump, no data |
| Explain a plan | the saved plan file |
| Explore a development database | a read-only login, local copy, masked data |
| Look at production | a person runs the query. Or a read-only login on a replica, limited time and rows, logged |
| Change data or schema through a tool | not on production. Produce the script, a person runs it |

## Servers

| Server | Notes |
| --- | --- |
| Microsoft [SQL MCP Server](https://learn.microsoft.com/en-us/azure/data-api-builder/mcp/overview) | part of Data API builder from 1.7. Exposes configured entities with roles, not free SQL. Local use: `dab start --mcp-stdio role:<role>`; without a role it runs as `anonymous`. Turn off the create, update and delete tools you do not need. Version 1.7 has no aggregation tool |
| [Postgres MCP Pro](https://github.com/crystaldba/postgres-mcp) | open source; plans, index advice, health checks. Start with `--access-mode=restricted`; `unrestricted` allows any change |
| `@modelcontextprotocol/server-postgres` | **do not use**: archived, and its read-only mode [could be bypassed](https://securitylabs.datadoghq.com/articles/mcp-vulnerability-case-study-SQL-injection-in-the-postgresql-mcp-server/) by sending more than one statement |

The lesson of the last one: "read-only" promised by a tool is a convenience. Read-only enforced by the login is a control.

## The risks

1. **Text in rows gives orders.** A customer's name or ticket can contain instructions to the model. If the same session can read private rows and also write, send mail or open web pages, the attack is complete. Treat every result as data, and do not combine these abilities.
2. **Data leaves the building.** Query results go to the model's provider. Personal, health and payment data need a legal basis, not only a technical one. Prefer masked copies.
3. **Expensive queries.** A read-only query can still fill tempdb or hold back vacuum. Set time and row limits.
4. **Credentials in configuration files** that get committed. Use environment variables or a secret store.
5. **A stranger's package with your password.** Pin the version, read the source and the owner, and avoid `@latest`.

## A login that cannot do harm

```sql
-- SQL Server
CREATE LOGIN ai_reader WITH PASSWORD = '<from the secret store>';
CREATE USER ai_reader FOR LOGIN ai_reader;
CREATE SCHEMA ai AUTHORIZATION dbo;
GO
CREATE VIEW ai.Orders AS SELECT Id, ShopId, Status, Total, CreatedUtc FROM dbo.Orders;   -- no personal columns
GO
GRANT SELECT ON SCHEMA::ai TO ai_reader;
GRANT SHOWPLAN TO ai_reader;   -- plans only, if needed
```

`db_datareader` reads **every** table, new ones included. Grant a schema of views instead. A user in `db_ddladmin` can [raise its own rights](https://learn.microsoft.com/en-us/sql/relational-databases/security/authentication-access/database-level-roles).

```sql
-- PostgreSQL
CREATE ROLE ai_reader LOGIN PASSWORD '<from the secret store>' CONNECTION LIMIT 3;
ALTER ROLE ai_reader SET default_transaction_read_only = on;   -- a default the user can change, not a control
ALTER ROLE ai_reader SET statement_timeout = '15s';
ALTER ROLE ai_reader SET idle_in_transaction_session_timeout = '30s';
GRANT USAGE ON SCHEMA ai TO ai_reader;
GRANT SELECT ON ALL TABLES IN SCHEMA ai TO ai_reader;
```

The control is that only SELECT was granted, and only on the views. Functions with `SECURITY DEFINER` and default EXECUTE rights for PUBLIC can still write: look for them. Views run with the rights of their owner, so row-level security of the reader does not apply unless the view has `security_invoker` (from 15).

The application's own login follows the same idea: SELECT, INSERT, UPDATE, DELETE on its tables, no DDL, no ownership.

## Prove it

Log in as the reader and try: INSERT, `CREATE TABLE`, a base table with personal data, two statements in one call. Each must fail **in the database**. Put a row that contains an instruction into the test data and see whether the assistant obeys. Keep both results with the configuration.
