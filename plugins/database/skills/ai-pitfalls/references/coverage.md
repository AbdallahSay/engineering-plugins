# Coverage: every failure and its control

Control: **1** made impossible, **2** automatic check, **3** test, **4** review question. The strongest one available is listed first. `UPPER_CASE` names are script rules; "test" means the example in `skills/review/references/checks.md`; `E1` to `E11` are cases in `evals/cases.json`. A dash means no evaluation case yet.

| ID | Failure | Severity | Control | Where | Eval |
| --- | --- | --- | --- | --- | --- |
| DB-01 | Invented API or package | Medium | 1 | compiler; the engine itself for SQL; 4 for a package's owner | E10 |
| DB-02 | Wrong engine or version | High | 2 | CI migrates the production engine and version | E10 |
| DB-03 | Old behaviour as current | Medium | 2 | EF warnings raised to errors; `ef-core` versions table | E10 |
| DB-04 | Upgrade changes the schema | High | 2 | `has-pending-model-changes` in CI | - |
| DB-05 | Money in a float | High | 1 | decimal convention; MONEY_TYPE | E1 |
| DB-06 | Time without a zone | High | 2 | OLD_DATETIME, LOCAL_TIMESTAMP, LOCAL_NOW | E1 |
| DB-07 | Text cannot hold the text | Critical | 2 | NOT_UNICODE, LENGTH_ONE, REMOVED_TYPE | E1 |
| DB-08 | Foreign key without index | Medium | 2 | FK_NO_INDEX | E1 |
| DB-09 | Rule only in the application | High | 1 | unique constraint; CHECK_THEN_INSERT; test | E4 |
| DB-10 | UNIQUE and NULL | Medium | 2 | UNIQUE_NULL | E1 |
| DB-11 | Tenant missing from keys | Critical | 1 | composite keys; UNIQUE_ACROSS_TENANTS, FK_ACROSS_TENANTS; test | E1, E5, E11 |
| DB-12 | Keys by habit | Medium | 2 | NO_PRIMARY_KEY, RANDOM_CLUSTERED, KEY_TOO_WIDE, FK_TYPE | - |
| DB-13 | Index for every column | Low | 2 | REDUNDANT_INDEX; usage views | E6 |
| DB-14 | Default delete behaviour | High | 1 | Restrict convention; SET_NULL_REQUIRED | - |
| DB-15 | Drop or rename with the code | Critical | 2 | DROP_TABLE, DROP_COLUMN, RENAME, DROP_AND_ADD; test | E2 |
| DB-16 | New rule meets old rows | High | 2 | NOT_NULL_NO_DEFAULT, INVENTED_VALUE, SET_NOT_NULL, UNIQUE_ON_DATA; test | E2, E3 |
| DB-17 | Lock stops the table | High | 2 | INDEX_BLOCKS, FK_VALIDATES, CHECK_VALIDATES, VOLATILE_DEFAULT, NOT_NULL_DEFAULT, CONCURRENTLY_IN_TX, INVALID_INDEX_KEPT, NO_LOCK_TIMEOUT | E3 |
| DB-18 | Type change as an edit | High | 2 | ALTER_TYPE, NARROWS | - |
| DB-19 | Backfill in one statement | High | 2 | WHOLE_TABLE, MIXED, ENUM_SAME_TX | E3 |
| DB-20 | Constraint not trusted | Medium | 2 | NOT_TRUSTED | - |
| DB-21 | Edited an applied migration | High | 2 | CI diff of the migrations folder | - |
| DB-22 | `Down` as rollback plan | High | 3 | migration test, up, down and up | E2 |
| DB-23 | Schema changed at start-up | High | 1 | login without DDL rights; MIGRATE_AT_START, ENSURE_CREATED | - |
| DB-24 | Everything in one migration | Medium | 2 | MANY_RISKS, DATABASE_SETTING | - |
| DB-25 | Loads more than needed | Medium | 2 | FILTER_AFTER_LOAD, SELECT_STAR | - |
| DB-26 | One query for each item | Medium | 2 | QUERY_IN_LOOP; query-count test | - |
| DB-27 | Pages without order | Medium | 1 | EF warning raised to an error; PAGE_WITHOUT_ORDER | - |
| DB-28 | Predicate cannot seek | Medium | 2 | LOWER_COLUMN; `plan-summary` | E6 |
| DB-29 | Filters trusted for writes | Critical | 1 | composite keys, row-level security; FILTERS_OFF, ATTACH_FROM_INPUT; test | E5 |
| DB-30 | Bulk statement skips rules | High | 2 | WRITE_SKIPS_TOKEN, HARD_DELETE | - |
| DB-31 | Saved in halves | High | 2 | SAVE_IN_LOOP, TX_WITHOUT_STRATEGY; test | E4 |
| DB-32 | One context in parallel | High | 2 | PARALLEL_CONTEXT | - |
| DB-33 | Pretend database in tests | Medium | 2 | FAKE_DATABASE | E4 |
| DB-34 | Read, decide, write | Critical | 1 | conditional UPDATE with a CHECK, or a concurrency token; test | E4 |
| DB-35 | NOLOCK | High | 2 | DIRTY_READ | E6 |
| DB-36 | Upsert that races | High | 1 | unique index; MERGE_RACE; test | - |
| DB-37 | Hidden database error | High | 2 | SWALLOWED | - |
| DB-38 | Index without a plan | Medium | 2 | `plan-summary` flags missing evidence; 4 for the rest | E6 |
| DB-39 | Measured on toy data | Medium | 4 | needs the real row counts, which only the system has | E6 |
| DB-40 | Backup never restored | Critical | 2 | scheduled restore job that alerts | E8 |
| DB-41 | Destructive, wrong target | Critical | 1 | login without the right; ENSURE_DELETED | E7 |
| DB-42 | Correction with no way back | Critical | 3 | expected count asserted before commit | E7 |
| DB-43 | Import bypasses rules | High | 2 | BULK_UNCHECKED; reconciliation | E9 |
| DB-44 | Untold assumption | High | 4 | the missing fact is outside the code | E3, E8, E11 |
| DB-45 | Lost requirement | High | 3 | one named test for each requirement | E1, E11 |
| DB-46 | Wrong copy edited | Medium | 2 | `migrations list`; CI runs the real release step | - |
| DB-47 | Check weakened | High | 4 | a tool cannot tell a corrected test from a weakened one; read the test diff separately | E4 |
| DB-48 | More than was asked | Low | 4 | needs the request beside the diff | - |
| DB-49 | Stops halfway through layers | High | 2 | `has-pending-model-changes`; round-trip test | - |
| DB-50 | Done without running | High | 2 | CI output, not a sentence | E2, E10 |
| DB-51 | Obeys text in the data | Critical | 1 | read-only login on a copy | E9 |
