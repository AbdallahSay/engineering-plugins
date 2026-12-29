# Finding boundaries

Judgement unless linked.

## Five ways to find candidates

1. **Follow the words.** Where one word means different things, a boundary runs between them: "product" in the catalogue (name, photos), in the warehouse (weight, shelf), in billing (tax code). This is a [bounded context](https://martinfowler.com/bliki/BoundedContext.html). One `Product` class with forty nullable fields is the symptom of ignoring it.
2. **Follow the invariants.** Write what may never be wrong, and the data each rule reads. That data stays together.
3. **Follow the changes.** `coupling.mjs` shows what changes together. [Parnas (1972)](https://wstomv.win.tue.nl/edu/2ip30/references/criteria_for_modularization.pdf): start from a list of difficult or changeable decisions and hide each in one module. Don't start from the steps of the process.
4. **Follow the people.** Who asks for the change? Finance, the warehouse and marketing rarely share one module well.

5. **Follow the running code.** Names mislead. Shopify [reports](https://shopify.engineering/a-packwerk-retrospective) "billing settings" that held a flag needed by every request, so it belonged at the base, not in billing. Ask what is loaded and called when an operation runs.

Nouns from the database schema are the weakest guide. "Customers", "Orders" and "Products" as modules usually give an order operation that needs all three.

## Tests for a proposed boundary

| Question | Good answer |
| --- | --- |
| Can you say its job in one sentence without "and"? | Yes |
| Which facts does it own, exclusively? | A list |
| What does a typical request need from other modules? | Nothing, or an ID and one question |
| Which operations change it **and** another module in one transaction? | None, or few and named |
| Could its tables be renamed without telling anyone? | Yes |
| What happens to the others if it is switched off? | They degrade; they don't stop |
| Who approves a change to its contract? | A name |

Two or more bad answers: move the line. Three modules with clear edges beat eight that chat.

Is the invariant real? Developers invent some. [Vernon's question](https://www.dddcommunity.org/library/vernon_2011/): is it the job of the user who runs this operation to make the data consistent? Yes: same transaction. Somebody else's job, or the system's: a delay is probably fine; ask how long.

Then write the confirmed ones into the rules file as `invariants`, so that `depmap.mjs` reports a line drawn through them later.

## Hide first, or fix the direction first?

Good sources disagree. [Grzybek](https://www.kamilgrzybek.com/blog/posts/modular-monolith-architecture-enforcement) hides everything by default and lets the compiler guard it. Shopify found that a clean public interface over a tangled graph only added indirection, and dropped its privacy check. What decides:

- **New module, or few cycles**: hide from the first day; in .NET `internal` costs one word.
- **A tangle in which everything reaches everything**: first direction and cycles, then contracts for modules that have stopped moving.

## Data that seems to belong to everyone

- **Reference by identity.** Ordering stores `ProductId`, plus what it must remember: name and price **at the time of ordering**. That is not duplication; the order's price and the catalogue's price are different facts.
- **Split the entity by reason to change**, with the same ID in each module: `Catalogue.Product`, `Stock.StockItem`.
- **Users and tenants**: keep identity in one module and pass `UserId` and `TenantId` as values.
- **Lookup data** (countries, currencies): shared part, read only.

## Size

Too big: several people edit it weekly for unrelated reasons, or you need folders inside folders inside folders to find things.
Too small: one table and one caller, every request passes through to another module, or its name is a verb from one use case.
When unsure, start with fewer. Splitting a clean module is easier than merging two with separate histories and data.

## The shared part

Allowed: identifiers, money, clock, result or error shape, paging, test fixtures.
Not allowed: entities, "base service", permissions of one module, anything with a business noun.
Rule: a change requested **by** one module **for** one module belongs to that module. A shared part that changes every week couples everybody; look at its rank in `coupling.mjs`.

## Screens and reports that need several modules

A dashboard over five modules does not prove that the boundaries are wrong. Cheapest first:

1. The screen or endpoint asks each module and combines one page of results. Watch for one call per row: contracts need a batch form.
2. A read model owned by a **reporting** module: views or tables fed from the others. It may read across schemas, nothing may write through it, and the exception is written down.
3. Copies fed by events, when volume or independence demands it.

Never solve it by letting modules query each other's tables one by one. The exceptions become the structure.

## Worked failure (invented example)

A training platform was split into Courses, Lessons, Prices and Timetables, because those were the tables. Publishing a course had to check that it had a price, at least one lesson and a valid timetable: four modules in one transaction. Events were added, then a "publishing coordinator", then a nightly repair job. The invariant had named the module from the start: one Course module with four tables.

Lesson: write the invariants **before** the module list. If a sentence that begins with "may never" mentions two modules, the line between them is wrong or needs a deliberate protocol.
