# Database library

★ start here. † not studied: only its page was opened, so nothing here rests on it. Links opened December 2026. What was really read, and what it changed: `sources.md`.

## Indexes and query plans

- ★ [Use The Index, Luke](https://use-the-index-luke.com) (Markus Winand). How indexes work, for developers, across engines. Read it first; the chapter on [paging without OFFSET](https://use-the-index-luke.com/no-offset) alone repays the visit.
- [PostgreSQL: Using EXPLAIN](https://www.postgresql.org/docs/current/using-explain.html). The official way to read a plan.
- [explain.dalibo.com](https://explain.dalibo.com). Draws a PostgreSQL plan. It stores what you paste, so remove private data or use the offline version.
- [pgMustard's EXPLAIN glossary](https://www.pgmustard.com/docs/explain). Looks up one unknown line of a plan.
- [Slow in the Application, Fast in SSMS?](https://www.sommarskog.se/query-plan-mysteries.html) (Erland Sommarskog). SQL Server, long and complete. For the day a query is slow only in production.
- [Dynamic Search Conditions](https://www.sommarskog.se/dyn-search.html) (the same author). Search screens with many optional filters.
- [Erik Darling's blog](https://erikdarling.com). SQL Server tuning, short posts with demos.
- [How Good Are Query Optimizers, Really?](https://www.vldb.org/pvldb/vol9/p204-leis.pdf) Paper. Why wrong row estimates matter more than the cost model.

## Design

- ★ [Don't Do This](https://wiki.postgresql.org/wiki/Don%27t_Do_This). PostgreSQL wiki, half an hour, saves years.
- [SaaS tenancy patterns](https://learn.microsoft.com/en-us/azure/azure-sql/database/saas-tenancy-app-design-patterns). Microsoft's comparison of the ways to separate customers.
- [Storing UTC is not a silver bullet](https://codeblog.jonskeet.uk/2019/03/27/storing-utc-is-not-a-silver-bullet/) (Jon Skeet). Before storing any future appointment.
- [Unicode Collation Algorithm](https://www.unicode.org/reports/tr10/). Reference for sorting and comparing text, Arabic included.
- [The Art of PostgreSQL](https://theartofpostgresql.com) (Dimitri Fontaine). Book, paid. SQL as a programming language.

## Transactions and distributed data

- ★ [Designing Data-Intensive Applications](https://dataintensive.net) (Martin Kleppmann, second edition with Chris Riccomini). Book, paid. The chapter on transactions explains lost updates and write skew better than any manual.
- [Feral Concurrency Control](http://www.bailis.org/papers/feral-sigmod2015.pdf) and [ACIDRain](http://www.bailis.org/papers/acidrain-sigmod2017.pdf). Papers: what happens when the application guards the rules, and how it is attacked.
- [Hermitage](https://github.com/ept/hermitage). Tests that show what each isolation level really does in each engine.
- [SQL Server locking and row versioning guide](https://learn.microsoft.com/en-us/sql/relational-databases/sql-server-transaction-locking-and-row-versioning-guide). Reference.
- [PostgreSQL: transaction isolation](https://www.postgresql.org/docs/current/transaction-iso.html). Short, precise.

## Changing a live schema

- ★ [Evolutionary Database Design](https://martinfowler.com/articles/evodb.html) and [Parallel Change](https://martinfowler.com/bliki/ParallelChange.html). The ideas behind expand and contract.
- [GitLab: avoiding downtime in migrations](https://docs.gitlab.com/development/database/avoiding_downtime_in_migrations/). Rules of a large team, with their reasons.
- [strong_migrations](https://github.com/ankane/strong_migrations). For Rails, but its list of dangerous operations is worth reading on any stack.
- [Zero-downtime migrations: lock_timeout and retries](https://postgres.ai/blog/20210923-zero-downtime-postgres-schema-migrations-lock-timeout-and-retries). Why a fast ALTER can stop a site.
- [The hard parts](https://gocardless.com/blog/zero-downtime-postgres-migrations-the-hard-parts/) (GoCardless). A short, honest account of an outage from an empty table.
- [Anatomy of table-level locks](https://indico.cern.ch/event/1471762/contributions/6280214/attachments/2998586/5283375/Anatomy%20of%20Table-Level%20Locks%20in%20PostgreSQL%20-%20CERN.pdf) (PGDay CERN 2025). Slides of a talk; a clear picture of the lock queue.
- [Squawk](https://squawkhq.com/docs/rules) (linter), [pgroll](https://github.com/xataio/pgroll), [gh-ost](https://github.com/github/gh-ost). Tools for PostgreSQL and MySQL.
- [Online schema change in F1](https://research.google/pubs/online-asynchronous-schema-change-in-f1/). Paper, for the theory.

## EF Core

- ★ [Performance](https://learn.microsoft.com/en-us/ef/core/performance/). Official. Efficient querying first.
- [Applying migrations](https://learn.microsoft.com/en-us/ef/core/managing-schemas/migrations/applying). Bundles, scripts, and why not at start-up.
- [Handling concurrency conflicts](https://learn.microsoft.com/en-us/ef/core/saving/concurrency).

## Running a database

- ★ [GitLab's postmortem of 31 January 2017](https://about.gitlab.com/blog/postmortem-of-database-outage-of-january-31/). Read it before planning backups.
- [Data integrity](https://sre.google/sre-book/data-integrity/), in Google's SRE book. Free online. Why the restore is the product, and the backup only a means.
- [Ola Hallengren's maintenance solution](https://ola.hallengren.com). SQL Server backup, integrity and index scripts.
- [First Responder Kit](https://www.brentozar.com/first-aid/) (Brent Ozar). Free health checks for SQL Server.
- [CHECKDB from every angle](https://www.sqlskills.com/blogs/paul/category/checkdb-from-every-angle/) (Paul Randal). For the day of corruption, preferably before.
- [pgBackRest](https://pgbackrest.org). Backup tool and a good manual.
- [postgresqlco.nf](https://postgresqlco.nf). What each PostgreSQL setting does.

## How it works inside

- [The Internals of PostgreSQL](https://www.interdb.jp/pg/) (Hironobu Suzuki). Free book.
- † [CMU 15-445 Database Systems, Fall 2025](https://www.youtube.com/playlist?list=PLSE8ODhjZXjYMAgsGH-GtY5rJYZ6zjsd5). University course on how a database is built.
- † [How to Think Like the SQL Server Engine](https://www.youtube.com/playlist?list=PLDYqU5RH_aX1VSVvjdla9TOKf939UhIDB). Videos on pages, seeks and scans.

## بالعربي

- [فهم قواعد البيانات العلاقية](https://academy.hsoub.com/programming/sql/%D9%81%D9%87%D9%85-%D9%82%D9%88%D8%A7%D8%B9%D8%AF-%D8%A7%D9%84%D8%A8%D9%8A%D8%A7%D9%86%D8%A7%D8%AA-%D8%A7%D9%84%D8%B9%D9%84%D8%A7%D9%82%D9%8A%D8%A9-r2216/) (أكاديمية حسوب). اتقرا جزء منه: المفاتيح والعلاقات والمعاملات لأول مرة.
- † [Database Indexing Full Course شرح بالعربي + Execution Plans](https://www.youtube.com/watch?v=0ylnRtBQ7k8). لو عايز تفهم الـ indexes من الأول مع قراءة الـ plans.
- † [الفهرسة في قواعد البيانات](https://www.youtube.com/watch?v=pBEVuc3rPYM). مدخل لفكرة الـ index.
- † [كورس SQL Server بالعربي](https://www.youtube.com/playlist?list=PLv3VqjyehAoTPEc-D3RsgjuemwfZeX3uf). للبداية من الصفر.

لم نجد مصدرًا عربيًا قويًا عن مستويات العزل أو تغيير الجداول من غير توقف. الفيديوهات دي ماتشافتش: نعرف صفحتها بس.

## Official documentation

[SQL Server](https://learn.microsoft.com/en-us/sql/sql-server/) · [PostgreSQL](https://www.postgresql.org/docs/current/index.html) · [EF Core](https://learn.microsoft.com/en-us/ef/core/) · [Npgsql](https://www.npgsql.org/doc/index.html) · [MySQL 8.4](https://dev.mysql.com/doc/refman/8.4/en/) · [SQLite](https://www.sqlite.org/docs.html)
