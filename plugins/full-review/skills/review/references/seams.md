# Joints between areas

Each side can look correct alone. Trace one value the whole way: input → request → validation → code → column → response → screen → export or email.

## Contract

| Joint | How it breaks | Check |
| --- | --- | --- |
| Field renamed on the server | Client reads `undefined` and shows an empty cell; nothing fails | Search the old name in every client, test, document, email template |
| Optional added on one side only | Server treats missing as `null` and clears stored data | Send the request of the previous client version |
| Enum gains a value | Old client falls to `default`, or crashes | Search every `switch`, map and filter over it |
| Number type | 64-bit IDs lose digits in JavaScript above 2^53 − 1 | Send IDs as text, or prove the range |
| Dates | `new Date('2026-05-01')` is midnight UTC, so it shows 30 April west of Greenwich | Round trip with a browser in another zone |
| Errors | Server returns ProblemDetails, client expects `message` | Force one validation error and look at the screen |
| Lengths | Form allows 200, API 150, column 100 | Compare all three numbers |
| Sort and page | Sort key is not unique, so pages repeat and skip rows | Add the ID as the last key |

## Database and code

- The model changed but no migration did, or the migration does more than the change needs. Read the generated SQL (`dotnet ef migrations script <previous>`), not only the C#. The [EF Core documentation](https://learn.microsoft.com/en-us/ef/core/managing-schemas/migrations/applying) warns that a column meant to be renamed may be dropped instead. CI check: `dotnet ef migrations has-pending-model-changes`.
- A unique index is added but old data already has duplicates: the deploy fails half way. Query production-like data first.
- A column becomes required: what do existing rows get, and what does the old version insert during the deploy?
- The rule lives only in the form. The import, the admin tool and the seed script skip it.

## Permission

The button is hidden but the endpoint is open. Or the endpoint is closed and the screen shows an endless spinner. Check both, plus the list, count, export and search of the same thing.

## Cache and rendering

- After a write, name every place the old value can live: memory, shared cache, CDN, browser, service worker, server-rendered HTML, search index. Who clears each?
- A cached response that depends on user, tenant, language or cookie must have that in its key.
- Do server rendering and the browser compute the same text? Dates, random values and locale formatting differ between runtimes.

## Configuration and delivery

- The new setting exists in code, example, deployment and documentation. `release-facts.mjs` finds the gaps.
- When it is missing: a safe value or a refusal to start. A silent fallback to a development value is the worst choice.
- A feature behind a flag is tested on **and** off. Who removes the flag?

## People

Text changed in English but not in Arabic. A new state has no label, icon or colour. The support team, the help page and the email still describe the old behaviour.

## Example

*Diff*: the API renames `isAvailable` to `availability` (`"available" | "sold_out"`), with tests. *Looks right*: types compile, tests are green.

*Found by tracing*: (1) open tabs run the old bundle and read `undefined`, so every item looks sold out until a reload; (2) the server-rendered page is cached for ten minutes with the old shape; (3) structured data still reads the old field.

*Fix*: send both fields for one release, then remove the old one.
