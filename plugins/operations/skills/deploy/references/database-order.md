# Database and release order

The database has one version at a time; the application has two during a release and after a rollback. So the schema must serve both. How to write a safe migration belongs to `database`; this page is about order and stopping.

## Expand, move, contract
| Release | Schema | Program |
|---|---|---|
| 1 expand | add the new column, nullable or with a default | writes old and new, reads old |
| between | fill old rows in small groups | unchanged |
| 2 move | unchanged | reads new, still writes both |
| 3 contract | remove the old column | knows only the new |

After release 1 or 2 the previous version still runs. After 3 it does not: that is the point of no return, so give it its own release and a pause. AWS describes the same idea for data formats: first a release that can *read* the new format everywhere, then one that writes it ([rollback safety](https://aws.amazon.com/builders-library/ensuring-rollback-safety-during-deployments/)).

A rename is never one step. Neither is "make it required": add, fill, check that no empty row remains, then add the constraint.

## Order on the day
1. Is a recent backup restorable? For a risky change take a new one now and note its time.
2. Run the migration as its own step, with an account that may change tables. The service account may not.
3. Set a lock wait limit, so that the migration gives up instead of blocking every user behind it. The time a lock is held matters more than total duration; ask `database` for the statement in your system.
4. Check: the migration table shows the expected last entry, and the running (old) version still answers.
5. Release the program.

## With EF Core
- A reviewed SQL script (`dotnet ef migrations script --idempotent`) or a migration bundle built in CI. Both leave production without the SDK. [Applying migrations](https://learn.microsoft.com/en-us/ef/core/managing-schemas/migrations/applying) lists the trade-offs and warns about applying at start-up in production.
- An idempotent script is safe to run twice. It is not safe to run half: read which statements run outside a transaction.
- The tool's version should match the package's version.

## Way back
Decide before the release, and write it in the plan:

| Situation | Way back |
|---|---|
| Only additions | previous program; leave the new columns |
| Data written in a new form | previous program only if it can read that form (tested) |
| Column or table removed | no quick way back: forward repair, or restore with loss of everything since the backup |
| Migration stopped half way | read what was applied; finish or undo by hand with `database` |

`Down` migrations look like a way back. They often drop the new column together with what users wrote into it. Run one in production only when that loss was named and accepted.

## Questions that stop a release
- Does the version now in production pass its tests against the new schema?
- Which statement needs a full table rewrite or a long lock, on the real number of rows?
- If the program is returned tomorrow, what happens to rows written tonight?
- Who may run the migration, and where is its output kept?

If one of these has no answer, that is the finding. Say it; do not release around it.

## Several customers in one database
A migration touches all of them at once; there is no "try with one customer" for the schema. Use a feature switch to open the new behaviour for one customer first. With a database per customer you can go one by one, but then different schema versions exist for days: the program must read the version, and a failed customer needs a list, not a log line.
