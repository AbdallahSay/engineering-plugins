# Library

Links opened on 2026-12-28. ★ = start here. † = found by search; title and author confirmed, content not vetted. What was really read is in `sources.md`.

## Choosing a structure

- ★ [Monolith First](https://martinfowler.com/bliki/MonolithFirst.html), Martin Fowler, and the reply [Don't start with a monolith](https://martinfowler.com/articles/dont-start-monolith.html), Stefan Tilkov: read both before any debate about services.
- ★ [Modular Monolith: A Primer](https://www.kamilgrzybek.com/blog/posts/modular-monolith-primer), Kamil Grzybek: what makes a module a module.
- ★ [Vertical Slice Architecture](https://www.jimmybogard.com/vertical-slice-architecture/), Jimmy Bogard: grouping by operation instead of layer.
- [Presentation Domain Data Layering](https://martinfowler.com/bliki/PresentationDomainDataLayering.html): when layers belong on top, and when inside.
- [Hexagonal Architecture](https://alistair.cockburn.us/hexagonal-architecture), Alistair Cockburn: the original ports and adapters. Notice how little it prescribes about folders.
- [The Clean Architecture](https://blog.cleancoder.com/uncle-bob/2012/08/13/the-clean-architecture.html), Robert C. Martin, and [The Onion Architecture](https://jeffreypalermo.com/2008/07/the-onion-architecture-part-1/), Jeffrey Palermo: the direction of dependencies.
- [The Majestic Monolith](https://signalvnoise.com/svn3/the-majestic-monolith/), David Heinemeier Hansson: the case for staying small and whole.
- [Microservice Premium](https://martinfowler.com/bliki/MicroservicePremium.html) and [Microservice Trade-Offs](https://martinfowler.com/articles/microservice-trade-offs.html).
- [Common web application architectures](https://learn.microsoft.com/en-us/dotnet/architecture/modern-web-apps-azure/common-web-application-architectures), Microsoft: the source of many .NET templates; read it critically.
- [Is Design Dead?](https://martinfowler.com/articles/designDead.html): planned and evolving design.

## Boundaries and enforcement

- ★ [A Packwerk Retrospective](https://shopify.engineering/a-packwerk-retrospective), Shopify: what a large company learned from a boundary tool. Earlier parts: [Deconstructing the Monolith](https://shopify.engineering/deconstructing-monolith-designing-software-maximizes-developer-productivity), [Under Deconstruction](https://shopify.engineering/shopify-monolith).
- [On the Criteria To Be Used in Decomposing Systems into Modules](https://wstomv.win.tue.nl/edu/2ip30/references/criteria_for_modularization.pdf), D. L. Parnas, 1972: still the best few pages on hiding decisions.
- [Bounded Context](https://martinfowler.com/bliki/BoundedContext.html) · [Conway's Law](https://martinfowler.com/bliki/ConwaysLaw.html) · [Team Topologies key concepts](https://teamtopologies.com/key-concepts)
- Tools: [ArchUnitNET](https://archunitnet.readthedocs.io/en/stable/guide/) · [Spring Modulith](https://docs.spring.io/spring-modulith/reference/) · [Sheriff](https://github.com/sheriff-arch/sheriff) · [dependency-cruiser](https://github.com/sverweij/dependency-cruiser) · [Import Linter](https://import-linter.readthedocs.io/en/stable/)
- [Modern Architectures with Angular: strategic design with Sheriff](https://www.angulararchitects.io/en/blog/modern-architectures-with-angular-part-1-strategic-design-with-sheriff-and-standalone-components/)
- [Feature-Sliced Design](https://feature-sliced.design/docs/get-started/overview): a strict method for front ends. Useful vocabulary, heavy for small apps.

## Domain modelling

- ★ [Effective Aggregate Design](https://www.dddcommunity.org/library/vernon_2011/), Vaughn Vernon: three essays that prevent oversized aggregates.
- [Domain model purity vs. completeness](https://enterprisecraftsmanship.com/posts/domain-model-purity-completeness/) and [Domain services vs application services](https://enterprisecraftsmanship.com/posts/domain-vs-application-services/), Vladimir Khorikov.
- [DDD Reference](https://www.domainlanguage.com/ddd/reference/), Eric Evans: free summary of all terms.
- [Anemic Domain Model](https://martinfowler.com/bliki/AnemicDomainModel.html) beside [Transaction Script](https://martinfowler.com/eaaCatalog/transactionScript.html): a criticism, and the honest alternative.
- [Domain Driven Design in F#](https://fsharpforfunandprofit.com/ddd/), Scott Wlaschin: making wrong states impossible with types; useful in any typed language.

## Changing existing code

- ★ [Patterns of Legacy Displacement](https://martinfowler.com/articles/patterns-legacy-displacement/): how replacements really proceed.
- [Strangler Fig](https://martinfowler.com/bliki/StranglerFigApplication.html) · [Branch By Abstraction](https://martinfowler.com/bliki/BranchByAbstraction.html) · [Parallel Change](https://martinfowler.com/bliki/ParallelChange.html) · [Legacy Seam](https://martinfowler.com/bliki/LegacySeam.html)
- [How to break a Monolith into Microservices](https://www.martinfowler.com/articles/break-monolith-into-microservices.html), Zhamak Dehghani, and the way back: [Goodbye Microservices](https://www.twilio.com/en-us/blog/developers/best-practices/goodbye-microservices), Segment.
- [The Wrong Abstraction](https://sandimetz.com/blog/2016/1/20/the-wrong-abstraction), Sandi Metz: why some duplication is cheaper.
- [code-maat](https://github.com/adamtornhill/code-maat), Adam Tornhill: the reference tool for mining history.

## Architecture and AI-written code

- ★ [Evaluating AGENTS.md](https://arxiv.org/abs/2602.11988): when instruction files help, and what they cost.
- ★ [SlopCodeBench](https://arxiv.org/abs/2603.24755): how agents' code degrades over repeated changes.
- [Constraint Decay](https://arxiv.org/abs/2605.06445): structural demands lower the share of working code.
- [More Code, Less Reuse](https://arxiv.org/abs/2601.21276) · [AI-Generated Smells](https://arxiv.org/abs/2605.02741) · [Package hallucinations](https://arxiv.org/abs/2406.10279)
- [The Maintainability Gap](https://www.gitclear.com/the_ai_code_quality_maintainability_gap), GitClear: rising duplication and falling reuse. The publisher sells code analytics; weigh it accordingly.

## Example code

- [Modular Monolith with DDD](https://github.com/kgrzybek/modular-monolith-with-ddd): complete and deliberately rich. Study the module contracts; don't copy the weight.
- [eShop](https://github.com/dotnet/eShop), Microsoft: services, for comparison.
- Templates by [Jason Taylor](https://github.com/jasontaylordev/CleanArchitecture) and [Steve Smith](https://github.com/ardalis/CleanArchitecture): count the files for one new field before adopting.

## Talks

**None of the YouTube videos below, in either language, was watched or read for this plugin** (captions couldn't be retrieved). They are here for their speakers and titles. A talk that can be read: [Monolith Decomposition Patterns](https://www.infoq.com/presentations/microservices-principles-patterns/), Sam Newman, with transcript.

| Talk | By |
| --- | --- |
| [Modular Monoliths](https://www.youtube.com/watch?v=5OjqD-ow8GE) | Simon Brown, GOTO 2018 |
| [Domain-Driven Refactoring](https://www.youtube.com/watch?v=f64tZ90Dntg) | Jimmy Bogard, NDC London 2022 |
| [Vertical Slice Architecture](https://www.youtube.com/watch?v=SUiWfhAhgQw) | Jimmy Bogard, NDC |
| [Domain Driven Design: The Good Parts](https://www.youtube.com/watch?v=U6CeaA-Phqo) | Jimmy Bogard, NDC |
| [Finding Service Boundaries](https://www.youtube.com/watch?v=RhfyP8pEEc4) | Udi Dahan |
| [Design more decoupled services with one weird trick](https://www.youtube.com/watch?v=mT5bhj1Wygg) | Udi Dahan, NDC Oslo 2024 |
| [Majestic Modular Monoliths](https://www.youtube.com/watch?v=BOvxJaklcr0) | Axel Fontaine, Devoxx |
| [Treat Your Code as a Crime Scene](https://www.youtube.com/watch?v=7FApEq8wum4) | Adam Tornhill, GOTO 2016 |
| [Working Effectively with Legacy Code](https://www.youtube.com/watch?v=P_6eDL1aqtA) | Michael Feathers, Christian Clausen, GOTO 2023 |
| [Clean Architecture, Vertical Slices, and Modular Monoliths](https://learn.microsoft.com/en-us/shows/on-dotnet/on-dotnet-live-clean-architecture-vertical-slices-and-modular-monoliths-oh-my) † | On .NET Live |

### بالعربي

In writing: [المونوليث المعياري مقابل الخدمات المصغّرة](https://www.m365.fm/ar/community/u/mirko-p/blog/modular-monolith-vs-microservices-dotnet/), a short .NET article, machine-translated from English. A search found no original Arabic article good enough to list.

| Video | By | Good for |
| --- | --- | --- |
| [Clean Architecture 10,000ft View](https://www.youtube.com/watch?v=DRSZ6V-eKUY) † | Metigator, عصام عبدالنبي | A first overview, .NET |
| [Introduction to Clean Architecture, ASP.NET Core Web API](https://www.youtube.com/watch?v=iowmQe-lEpc) † | Coding-Future | Following along in code |
| [Monolithic, Modular Monolithic and Microservices](https://www.youtube.com/watch?v=GiXA1epcaKE) † | Nader Medhat | Comparing the three quickly |
| [Microservices vs Monolith، كلام في البرمجة](https://www.youtube.com/watch?v=Eas8iZer9Ig) † | Yehia Tech | A long discussion |
| [ما هي معمارية الشرائح العمودية](https://www.youtube.com/watch?v=6bdfOBTYW7A) † | المجتمع اليمني للمطورين | Vertical slices, theory |
| [شرح Domain Driven Design بالعربي](https://www.youtube.com/watch?v=bEI4RW3ULvI) † | GalalDev | DDD terms |
| [سيرة الـ Domain Driven Design](https://www.youtube.com/watch?v=O5Bjuc6DX6Q) † | Mohamed Elsherif | DDD, long live session |
| [Software Architecture بالعربي](https://www.youtube.com/watch?v=Z1ivk69FxwY) † | Mohamed Elsherif | Two-hour introduction |

## Books

- ★ *Working Effectively with Legacy Code*, Michael Feathers: seams and characterisation tests.
- *Learning Domain-Driven Design*, Vlad Khononov: the best current entry to boundaries.
- *Domain Modeling Made Functional*, Scott Wlaschin.
- *Monolith to Microservices*, Sam Newman: step patterns for both code and data.
- *Fundamentals of Software Architecture*, Mark Richards and Neal Ford.
- *Building Evolutionary Architectures*, Neal Ford, Rebecca Parsons, Patrick Kua: architecture rules as tests.
- [*Your Code as a Crime Scene*](https://pragprog.com/titles/atcrime2/your-code-as-a-crime-scene-second-edition/), second edition, Adam Tornhill.
- *A Philosophy of Software Design*, John Ousterhout: deep modules with small interfaces.
