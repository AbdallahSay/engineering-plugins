# Data

## Choosing a store

Default to a relational database. Leave it for a reason you can state.

| Need | Consider | Price |
| --- | --- | --- |
| Transactions, joins, changing queries | PostgreSQL, SQL Server, MySQL | Writes scale up first, out later |
| Known key lookups at very high scale | DynamoDB, Cassandra | Queries fixed at design time |
| Full-text or faceted search | OpenSearch, Elasticsearch | A copy to keep in sync; not the source of truth |
| Cache, counters, short-lived state | Redis, Valkey | Assume it can vanish |
| Files, images, backups | Object storage | No partial updates |
| Analytics over much history | ClickHouse, BigQuery, a warehouse | Loaded late, poor at point updates |
| Time-stamped metrics | Timescale, Prometheus | Cardinality limits |
| Nearest-neighbour search | pgvector first, then a dedicated store | Approximate results |

JSON columns in a relational database cover most "we need document storage" cases.

## Modelling

- List access patterns with frequency before choosing keys and indexes.
- Put invariants in the database: unique, foreign key, check, not null. Application checks lose races.
- **IDs**: time-ordered (UUIDv7, ULID, or bigint) for insert locality. Never rely on an unguessable ID for authorisation.
- **Money**: integer minor units plus currency, or decimal. Never floating point.
- **Time**: store UTC instants. For future local events also store the time zone name, since rules change.
- **Tenancy**: tenant ID on every row and in every unique index, enforced centrally (row-level security or a global filter), and tested.
- **Deletes**: decide between hard, soft and archive per entity. Soft delete complicates every unique index and every query.

## Indexes

- Equality columns first, then one range or sort column. Cover hot queries.
- Every index slows writes. Remove unused ones.
- Read the actual plan on production-sized data.
- Keyset pagination for deep lists; `OFFSET` reads everything it skips.

## Isolation

| Anomaly | Example | Stop it with |
| --- | --- | --- |
| Lost update | Two edits, one vanishes | Version column, or atomic `UPDATE … SET x = x - 1` |
| Oversell | Two buyers, last item | `UPDATE … WHERE stock >= n`, check rows affected |
| Write skew | Two doctors both go off call | Serializable, or lock a common row |
| Phantom duplicate | Two identical inserts | Unique constraint |

Know your default: PostgreSQL, SQL Server and Oracle default to read committed, MySQL InnoDB to repeatable read, and the same name behaves differently between products. Serializable needs a retry loop. Never hold a transaction open across a network call.

## Scaling, in order

1. Fix queries and indexes.
2. Bigger machine.
3. Cache, for read-heavy data that may be stale.
4. Read replicas. Replicas lag: route "read your own write" to the primary.
5. Partition large tables by time or tenant inside one database.
6. Move a separable workload to its own database.
7. Shard. Pick a key that spreads load and keeps each transaction inside one shard. Resharding is painful, so this is last.

## Changing a schema with no downtime

Expand (add nullable, additive) → write both → backfill in batches → verify → switch reads → stop old writes → contract in a later release. Every step must work with the previous app version still running.

## Keeping copies in sync

Never write to the database and then to a broker or search index and hope. Use a transactional outbox or change data capture, idempotent consumers, and a way to rebuild the copy from the source.
