# What was read, and what it changed

Read in December 2026, by an AI, as text. **Full**: the article to its end. **Part**: the sections that matter here. **Slides**: of a talk nobody here watched. No paid book was read. Not listed: official pages opened for one fact; they are linked beside that fact.

## Failures that happened

| Source | How | What it changed |
| --- | --- | --- |
| [GoCardless, hard parts](https://gocardless.com/blog/zero-downtime-postgres-migrations-the-hard-parts/) | full | `postgresql-ddl`: "empty is not safe"; name every table a statement locks |
| [GitLab, 31 January 2017](https://about.gitlab.com/blog/postmortem-of-database-outage-of-january-31/) | part (2017) | `incidents`: print the server name first. `operate/postgresql`: alert when no success is reported |
| [GitHub, 21 October 2018](https://github.blog/news-insights/company-news/oct21-post-incident-analysis/) | part (2018) | `operate/sql-server`: download time belongs to the restore time |
| [Sentry, wraparound](https://blog.sentry.io/transaction-id-wraparound-in-postgres/) | part (2015) | `operate/postgresql`: wraparound happens with autovacuum on |
| [Datadog, Postgres MCP](https://securitylabs.datadoghq.com/articles/mcp-vulnerability-case-study-SQL-injection-in-the-postgresql-mcp-server/) | part (2025) | `mcp`, DB-51: a read-only *mode* is not a permission |

## Papers and measured studies

| Source | How | What it changed |
| --- | --- | --- |
| [Feral Concurrency Control](http://www.bailis.org/papers/feral-sigmod2015.pdf) | part (2015) | DB-09 has a measured basis: 67 applications |
| [ACIDRain](http://www.bailis.org/papers/acidrain-sigmod2017.pdf) | part (2017) | DB-34: 22 holes, 17 of them not cured by the isolation level alone |
| [How Good Are Query Optimizers](https://www.vldb.org/pvldb/vol9/p204-leis.pdf) | part (2015) | `tune/postgresql`: a bad estimate after three joins is normal |
| [Critique of ANSI Isolation](https://www.cs.umb.edu/cs734/CritiqueANSI_Iso.pdf) | part (1995) | `isolation`: write skew kept apart from lost update |
| [Jepsen, PostgreSQL 12.3](https://jepsen.io/analyses/postgresql-12.3) | part (2020) | `isolation`: keep a constraint even under SERIALIZABLE |
| [Hermitage](https://github.com/ept/hermitage) | part: README, PostgreSQL and SQL Server tests | the table in `isolation`; MySQL's REPEATABLE READ line |
| [BIRD](https://arxiv.org/abs/2305.03111), [Spider 2.0](https://arxiv.org/abs/2411.07763) | abstracts | the limits in `ai-pitfalls` |

## Practitioners

| Source | How | What it changed |
| --- | --- | --- |
| [Use The Index, Luke](https://use-the-index-luke.com): six chapters | part | column order; the "most selective first" myth; paging by key; optional filters |
| [Dynamic Search](https://www.sommarskog.se/dyn-search.html), [Slow in the Application](https://www.sommarskog.se/query-plan-mysteries.html) (E. Sommarskog) | part (2026 revisions) | `tune/sql-server`: optional filters, `ARITHABORT`, the limit of the 2025 feature |
| [RCSI or SNAPSHOT](https://kendralittle.com/2016/02/18/how-to-choose-rcsi-snapshot-isolation-levels/) (K. Little) | most (2016) | `isolation`: which one, and the pooled level |
| [Don't Do This](https://wiki.postgresql.org/wiki/Don%27t_Do_This) | most | types table; `NOT IN`; half-open ranges |
| [Locale data changes](https://wiki.postgresql.org/wiki/Locale_data_changes) | most | `operate/postgresql`: which systems, which copies are safe |
| [lock_timeout and retries](https://postgres.ai/blog/20210923-zero-downtime-postgres-schema-migrations-lock-timeout-and-retries) (N. Samokhvalov) | most (2021) | `postgresql-ddl`: lock first, then lift the limit |
| [strong_migrations](https://github.com/ankane/strong_migrations) | part | exclusion constraints; timeouts on the role behind a pooler |
| [GitLab migration rules](https://docs.gitlab.com/development/database/avoiding_downtime_in_migrations/) | part | `recipes`: drop in a later release |
| [Online migrations](https://stripe.com/blog/online-migrations) (Stripe) | part | `recipes`: compare reads before switching |
| [Evolutionary design](https://martinfowler.com/articles/evodb.html), [Parallel Change](https://martinfowler.com/bliki/ParallelChange.html) | part | the steps of `recipes`; small migrations |
| [Storing UTC](https://codeblog.jonskeet.uk/2019/03/27/storing-utc-is-not-a-silver-bullet/) (J. Skeet) | part (2019) | `types-and-keys`: future appointments |
| [Data integrity](https://sre.google/sre-book/data-integrity/) (SRE book, public chapter) | part | `operate`: daily check of the vital rules |
| [Table-level locks](https://indico.cern.ch/event/1471762/contributions/6280214/attachments/2998586/5283375/Anatomy%20of%20Table-Level%20Locks%20in%20PostgreSQL%20-%20CERN.pdf) (PGDay CERN) | slides (2025) | `postgresql-ddl`: the split form of a volatile default |
| [MySQL request 118222](https://bugs.mysql.com/bug.php?id=118222) | summary (2025) | `arabic-text`: أ and ا stay apart on MySQL too |

Official manuals carry most of the rules: ALTER TABLE, locking, isolation, backup and row-level security for SQL Server and PostgreSQL, EF Core's notes from 8 to 11, MySQL online DDL, SQLite. All in part.

## Where good sources disagree

| Question | Positions | What decides |
| --- | --- | --- |
| Lock timeout | 50 ms, or 10 s | the pause your users accept |
| RCSI for an existing application | turn it on, or SNAPSHOT for reports first | whether old code depends on waiting |
| Optional filters | RECOMPILE, dynamic SQL, or the 2025 feature | how often it runs; how many filters |
| Volatile default on PostgreSQL | the CERN slides keep it in the first step; the manual says that this rewrites the table | the manual |
| Foreign key lock | GoCardless names ACCESS EXCLUSIVE; today's manual SHARE ROW EXCLUSIVE | the manual of your version |
| Index maintenance | [on a schedule](https://www.brentozar.com/archive/2013/09/index-maintenance-sql-server-rebuild-reorganize/) (2013), or statistics only | page density and time available, measured |
