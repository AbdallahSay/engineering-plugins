# Modelling decisions

Judgement unless linked. The words come from [Evans' DDD reference](https://www.domainlanguage.com/ddd/reference/).

## Entity or value

A value has no life of its own: two equal ones are interchangeable (money, address on an invoice, date range). Make it immutable and valid on creation. An entity is followed through changes.

Use a value type when at least one is true: it has rules, it has a unit, two of them are easily swapped (`Guid customerId, Guid orderId`), or it is always passed together. Don't wrap every string: `FirstName` with only a length limit adds conversion code to every border.

- `record struct` in C# always has a `default` that skips your constructor. For a value that must never be empty, use a class record, or treat `default` as invalid at the border.
- In TypeScript, types vanish at run time. A branded type prevents mix-ups between your own functions; data from outside still needs parsing.
- EF Core: a value converter for single values, [complex types](https://learn.microsoft.com/en-us/ef/core/modeling/complex-types) for several columns without identity, [owned types](https://learn.microsoft.com/en-us/ef/core/modeling/owned-entities) when a collection or own table is needed.

## Aggregate size

An aggregate is what must be consistent **immediately**, loaded and saved as one. Vernon's [essays on aggregate design](https://www.dddcommunity.org/library/vernon_2011/) argue for small ones that refer to others by identity.

| Sign | Do |
| --- | --- |
| Loading it reads hundreds of rows to change one | Split; keep a counter or total if a rule needs it |
| Two users edit unrelated parts and get version conflicts | Split along what they edit |
| A rule needs data from two aggregates | Ask whether a short delay is acceptable. If not, merge them, or lock deliberately |
| A collection grows for ever (comments, log lines) | It is not inside the aggregate |

One transaction, one aggregate is a good default, not a law. Vernon himself lists reasons to break it: creating a batch, no messaging in place, an imposed global transaction, query speed. In one database two aggregates may share a transaction when the business requires it. Say so in the code.

Before deciding, estimate volume: how many children after three years, how many loaded for the usual change?

## States

- A status with rules deserves a table: from, event, to, who, side effect. If you can't fill it in, the requirement is missing; ask.
- Keep it in one place, and refuse what is not listed.
- Several booleans (`IsPaid`, `IsCancelled`, `IsShipped`) allow combinations that nobody defined. Two independent facts are two fields; one process is one status.
- Two requests can move the same object at once: a version column, or an update with the expected status in the `WHERE` clause and a check of the affected rows.
- Store enum values with explicit numbers or names. Inserting a member in the middle of an implicit enum changes the meaning of old rows.

## Where does the rule go

Try in this order: value type, entity method, a function that receives all it needs, an operation that loads data and calls the function. A "domain service" is only the third one with a class around it.

A model without I/O can't answer "is this name taken?". Pass the answer in, let the database decide, or accept that the operation checks it. [Khorikov describes the trade-off](https://enterprisecraftsmanship.com/posts/domain-model-purity-completeness/) between purity, completeness and performance: you get two. His order: read and write at the edges of the operation if you can; if not, keep the model free of I/O and let the operation hold that one check.

## Anaemic or not

Fowler calls entities with only data an [anti-pattern](https://martinfowler.com/bliki/AnemicDomainModel.html), when the claim is a domain model. For storage-heavy modules, data classes plus handlers are fine, provided nobody calls them a domain model and pays its price. The real defect is the mixture: rich methods **and** public setters that go around them.

## Events

- Past tense, facts, small: `BookingCancelled(BookingId, At)`. An event that says what should happen next is a command with a wrong name.
- Decide for each reaction: same transaction (part of the operation) or after commit (may fail alone, must be repeatable). Write it at the subscription.
- Events between modules are contracts: identifiers and values, no entities.
- With one reaction, call the method.

## Errors

One shape for expected refusals across the project: a small closed set of reasons, translated to a response at the edge. Messages for people don't belong in the model; reasons do, so two languages are possible. Never decide on the text of an exception.

## Words

Keep one glossary: business term, code name, meaning, not to be confused with. In a bilingual project add the term in the second language. When two people use one word for two things, you have found a boundary, not a naming problem.
