# Fit questions

Professional judgement unless a source is linked. Numbers start a discussion; they are not limits.

## What each answer changes

**People.** One team of up to about eight can hold a codebase in their heads: boundaries serve readability, so folders and one check are enough. Several teams need boundaries that a build enforces and a named owner per module. Systems tend to mirror the groups that build them ([Conway's law](https://martinfowler.com/bliki/ConwaysLaw.html)); a module that two teams must edit for every change will not stay a module.

**Change pattern.** The strongest signal, and the one most often guessed. Read twenty merged changes.

| What you see | It suggests |
| --- | --- |
| A new field edits entity, DTO, mapper, service, repository, controller, client | The layers cost more than they protect. Group by feature |
| Rules change often, storage rarely | Give the rules one home without framework types |
| Screens change often, rules rarely | Thin server, most care in the front end |
| Most changes stay in one area | Boundaries are right; protect them |
| Two areas always change together | They are one module, or a contract is missing |
| The same rule fixed in three places | That rule has no owner |

**Domain complexity.** Count invariants, not entities. Ask what may never happen. "A room is never booked twice for the same hour" is an invariant. With a handful and no state machine, a [transaction script](https://martinfowler.com/eaaCatalog/transactionScript.html) per operation plus database constraints is the honest design. A domain model earns its place when rules interact, states have transitions, or one rule applies from several operations.

**Consistency.** List the facts that must change together. They belong in one module. A boundary through the middle of such a pair turns a transaction into a protocol with retries and compensation. That single mistake costs more than any folder layout.

**Independent scaling, release or failure.** "Might need" is a no. Accept a measured load difference, a legal or customer boundary, a part that crashes and must not take the rest down, or a different runtime. A background worker from the same codebase, started with another entry point, covers most cases without a service.

**Lifetime and operators.** A six-month campaign site may be one folder. A ten-year system needs replaceable edges: payment, identity, files, messages. Wrap those early; wrap the database only if you will really support two.

## When a style is the wrong answer

- **Clean or hexagonal everywhere**: interfaces with one implementation, four files per read, mapping between identical shapes. The protection is imaginary when the "domain" has no behaviour.
- **Vertical slices without review**: duplicated rules drift, because the style relies on someone noticing when to extract.
- **Modular monolith without a check**: a plain monolith with longer namespaces.
- **CQRS**: useful when reads and writes need different shapes or stores. Separate read queries are not CQRS and need no library. Fowler warns that for most systems it adds [risky complexity](https://martinfowler.com/bliki/CQRS.html).
- **Event sourcing**: only when the history is the product. Erasing personal data, changing old events and rebuilding projections all become your problem.
- **Services**: they start with a [fixed cost](https://martinfowler.com/bliki/MicroservicePremium.html).

## Start whole, or start split?

[Fowler](https://martinfowler.com/bliki/MonolithFirst.html) says monolith first, because boundaries are guesses at the start. [Tilkov](https://martinfowler.com/articles/dont-start-monolith.html) says that parts grown in one process become too entangled to separate later. Both agree that you must know the domain. So: split at the start only for a second version of a system you know well, with teams that must release alone; otherwise start whole, with checked borders, which answers Tilkov's objection.

## When agents write most of the code

Structure has a price there too. In [one benchmark](https://arxiv.org/abs/2605.06445), demanding four clean layers lowered the share of passed checks by about 9 points on average, and naming a database by 16 to 20. The effect varied much between models. Ask for the structure you need, one demand at a time, and test behaviour as well as layout.

## Three worked decisions (invented examples)

**Room booking, two developers, 14 tables, mostly forms.** Request: "clean architecture with CQRS". Three invariants, one about overlapping bookings. Recommendation: one web project, folder per feature, ORM in the handlers, overlap prevented in the database, one test project. Left out: mediator, repositories, domain project. Move on when a second entry point needs the same rules, or one feature folder is hard to scan.

**Shop, nine developers in two teams, weekly releases, orders and catalogue collide in merges.** Recommendation: modular monolith with Catalogue, Ordering and Billing, each one project with a public contract, separate schemas in one database, a rule check in CI. Ordering gets a domain model; Catalogue stays plain. Not services: nobody waits for another team's release yet. Move on when that starts, measured in days.

**Insurance pricing, one team, rules change monthly, called from web, batch and a partner API.** Recommendation: a pricing core without framework references, with tables of example cases as tests, and adapters around it. The rest stays feature folders.

## Signs to move on

Write two or three beside the decision, each observable:

- The share of commits that change two or more modules rises for two quarters (`coupling.mjs`).
- A module repeatedly needs its own release.
- Building or testing one area slows everyone after ordinary optimisation.
- A second team owns a module, or a second application needs its contract.
- One area's failure took down another, with an incident to show for it.
