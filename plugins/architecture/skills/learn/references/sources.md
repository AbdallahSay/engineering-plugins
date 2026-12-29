# Sources that were studied

Honest record for this plugin, December 2026. *Full* = the text from start to end. *Part* = the named or larger part. *Abstract* = only that. No video was watched; talks were read as transcripts. The fourth column says what the source changed here.

## Boundaries and structure

| Source | Date | Read | Changed |
| --- | --- | --- | --- |
| [A Packwerk Retrospective](https://shopify.engineering/a-packwerk-retrospective), Shopify | 2024 | Full | "Follow the running code" and the module-alone test (`boundaries`, `ci-and-ratchet`) |
| [Under Deconstruction](https://shopify.engineering/shopify-monolith), Shopify | 2020 | Nearly full | Choose an order whose half-finished state is useful (`recipes`) |
| [Architecture Enforcement](https://www.kamilgrzybek.com/blog/posts/modular-monolith-architecture-enforcement), Grzybek | 2020 | Most | Compiler before tests before review; one side of "hide or untangle first" |
| [Integration Styles](https://www.kamilgrzybek.com/blog/posts/modular-monolith-integration-styles), Grzybek | 2020 | Full | Default between call, message and shared table (`contracts`) |
| [On the Criteria…](https://wstomv.win.tue.nl/edu/2ip30/references/criteria_for_modularization.pdf), Parnas | 1972 | Second half | Start from changeable decisions, not process steps |
| [Bounded Context](https://martinfowler.com/bliki/BoundedContext.html), Fowler | 2014 | Full | "Follow the words" |
| [Presentation Domain Data Layering](https://martinfowler.com/bliki/PresentationDomainDataLayering.html), Fowler | 2015 | Full | Business areas on top, layers inside (`styles`) |
| [Vertical Slice Architecture](https://www.jimmybogard.com/vertical-slice-architecture/), Bogard | n.d. | Full | Slices need a team that notices when to extract |
| [In Defence of the Monolith 1](https://www.infoq.com/articles/monolith-defense-part-1/) and [2](https://www.infoq.com/articles/monolith-defense-part-2/), Haywood | 2017 | Most | Link table, and a veto on deletion (`contracts`) |
| [Agoda's modular API](https://www.infoq.com/news/2026/11/agoda-modular-monolith-framework/), InfoQ | 2026 | Full | Supports migrating only while touching code. Its review-time gains are self-reported, so not used as numbers |

## Choosing, splitting, merging

| Source | Date | Read | Changed |
| --- | --- | --- | --- |
| [Monolith First](https://martinfowler.com/bliki/MonolithFirst.html), Fowler | 2015 | Full | "Start whole, or start split?" |
| [Don't start with a monolith](https://martinfowler.com/articles/dont-start-monolith.html), Tilkov | 2015 | Nearly full | The opposite view, and the condition that decides |
| [Monolith Decomposition Patterns](https://www.infoq.com/presentations/microservices-principles-patterns/), Newman | 2020 | Transcript | Parallel run compares duration too; deploy is not release |
| [How to break a Monolith](https://www.martinfowler.com/articles/break-monolith-into-microservices.html), Dehghani | 2018 | Full | "Move or write again", edge first (`extract`) |
| [Goodbye Microservices](https://www.twilio.com/en-us/blog/developers/best-practices/goodbye-microservices), Segment | 2018 | Second half | Tests first, library figures (`merge`) |
| [From Microservice to Monolith](https://arxiv.org/abs/2308.15281), Su, Li, Taibi | 2023 | Results | Reasons for returning; four cases only (`merge`) |

## Domain and legacy

| Source | Date | Read | Changed |
| --- | --- | --- | --- |
| [Effective Aggregate Design](https://www.dddcommunity.org/library/vernon_2011/), Vernon | 2011 | I, II full; III end | "Whose job is it?", reasons to break the rule, volume estimate |
| [Purity vs completeness](https://enterprisecraftsmanship.com/posts/domain-model-purity-completeness/), Khorikov | 2020 | Full | Order of preference for I/O (`decisions`) |
| [Anemic Domain Model](https://martinfowler.com/bliki/AnemicDomainModel.html), Fowler | 2003 | Full | "Anaemic or not" |
| [The Wrong Abstraction](https://sandimetz.com/blog/2016/1/20/the-wrong-abstraction), Metz | 2016 | Full | Recipe "undo a wrong abstraction", AR-06 |
| [Legacy Seam](https://martinfowler.com/bliki/LegacySeam.html), Fowler | 2024 | Most | Seams as a place to test (`techniques`) |
| [Branch By Abstraction](https://martinfowler.com/bliki/BranchByAbstraction.html), Fowler | 2014 | Full | Delete the interface afterwards |
| [Patterns of Legacy Displacement](https://martinfowler.com/articles/patterns-legacy-displacement/) | 2024 | First half | "The same as today" is a poor goal (`evolve`) |
| [Large-Scale Changes](https://abseil.io/resources/swe-book/html/ch22.html), Google | 2020 | Most | Recipe "change hundreds of places" |

## Agents and measured quality

| Source | Date | Read | Changed |
| --- | --- | --- | --- |
| [Evaluating AGENTS.md](https://arxiv.org/abs/2602.11988) | 2026 | Results, conclusion | Corrected our first wording: the 20 % cost is for generated files; length showed no significant effect (AR-43) |
| [SlopCodeBench](https://arxiv.org/abs/2603.24755) | 2026 | Intro, results | Instructions lower the start, not the slope; limit for changed functions |
| [Constraint Decay](https://arxiv.org/abs/2605.06445) | 2026 | Results, conclusion | Structure costs agents correctness (`fit-questions`) |
| [Architecture as Capability Equalizer](https://arxiv.org/abs/2608.21747) | 2026 | Abstract, limits, conclusion | Contracts as code (`instructions`); a small experiment |
| [AI-Generated Smells](https://arxiv.org/abs/2605.02741) | 2026 | Results, limits | AR-01; one framework only |
| [More Code, Less Reuse](https://arxiv.org/abs/2601.21276) | 2026 | Results, limits | AR-27: reviewers don't object to copies |
| [Package hallucinations](https://arxiv.org/abs/2406.10279) | 2024 | Abstract | AR-36 |

## Official documentation, read in part

Claude Code [memory](https://code.claude.com/docs/en/memory), [hooks](https://code.claude.com/docs/en/hooks) and [permissions](https://code.claude.com/docs/en/permissions): `instructions`, AR-42. EF Core [testing strategy](https://learn.microsoft.com/en-us/ef/core/testing/choosing-a-testing-strategy): AR-03. [ArchUnitNET](https://archunitnet.readthedocs.io/en/stable/guide/) and [Sheriff](https://github.com/sheriff-arch/sheriff): `dotnet-tests`, `typescript`.

## Tried here instead of believed

Two saves without a transaction, internal controllers, transitive references, tests that select nothing, planted violations: run on small projects with .NET 10 and Node. Entries marked **Tested** come from that.

## Where they disagree

- Hide first or untangle first: `structure/references/boundaries.md`.
- Whole or split at the start: `choose/references/fit-questions.md`.
- Move code or write it again: `services/references/extract.md`.
- One aggregate per transaction, or not: `domain/references/decisions.md`.

## Not studied

All YouTube videos in the library, English and Arabic: captions couldn't be retrieved. The books listed there: nothing in this plugin claims to come from them. No original Arabic text on this subject was found that was worth using.
