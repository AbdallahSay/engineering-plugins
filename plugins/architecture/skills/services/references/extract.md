# Extracting a service

Fowler's site has a detailed [guide to breaking a monolith](https://www.martinfowler.com/articles/break-monolith-into-microservices.html); this is the short working order.

## Order of steps

1. **Module first.** Contract, no foreign table access, checks green (`structure`, `enforce`). Release.
2. **Separate the data inside the same server**: own schema, own login. Move joins to the contract. Release, and run it for some weeks. Most surprises appear here, while everything can still be undone with one deployment.
3. **Make calls ready for distance.** Batch operations, no chatty loops, timeouts, no exceptions as answers, identifiers for repeated requests. Still in process.
4. **Decide each interaction**: must answer now, may arrive later, or copy the data. A call per page view for data that changes daily should be a copy.
5. **Deploy the new host** with the same module code. Send a small share of traffic, or one customer. Keep the old path.
6. **Move the writes once**, at one moment, with one owner. Two writers for the same data is a state to avoid even for a day; if unavoidable, name which one is right.
7. **Move the data** if it gets its own server: copy, catch up, compare counts and sums, switch, keep the old copy read-only for an agreed time.
8. **Delete** the old path, the switch and the old tables. Extraction ends here, not at step 5.

## What is shared, and what must not be

| Share | Don't share |
| --- | --- |
| Contract description (OpenAPI, message schema) with a version | Entity classes, `DbContext`, repositories |
| Small technical packages: tracing, authentication set-up | "Common" with business rules |
| Test cases for the contract | A test database |

A shared package that must be upgraded in all services at once makes one deployable out of them again.

## Data

- **One login per service, with rights only on its own schema.** That turns the rule into a refusal by the server (AR-45). Review can't see a report or a script that reads the wrong table; a permission can.
- IDs that cross the border are opaque to the other side.
- Foreign keys end at the border: decide what happens to references when the target is deleted. Usually it is not deleted, only marked.
- Reports that joined everything need a new home **before** the split. Reporting is the most common reason why extractions stall.

## Sign-in and tenant

The new service verifies who is calling by itself; "it is internal" is not a check. The tenant travels in the token or envelope, and is verified. Details: `app-security`.

## Signs of a distributed monolith

- Two services usually change in the same pull request, or wait for each other's release.
- They read the same tables.
- One request passes through four of them in sequence.
- Local development needs all of them running.
- A shared library version must match everywhere.

Two or more: read `merge.md` before extracting anything else.

## Time and people

Expect the first extraction to take several times longer than the code suggests: pipeline, secrets, monitoring and on-call come with it. Choose a part with little risk and few callers first, not the most painful one. Give no date without having done step 2.

## Move the code or write it again?

The guide linked above prefers writing the capability anew, because old code carries old assumptions; this page moves the module. The condition: **move** logic that is valuable, tested and hard to know again (prices, rules, calculations). **Write again** what is mostly plumbing, or what nobody understands but everybody can specify. Then `evolve` applies: record behaviour first.

A service that calls back into the old application for every request has only moved the dependency. Take something out at the edge first, and break a concept that everything touches, such as the session, early.
