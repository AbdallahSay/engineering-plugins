# Styles compared

The names overlap: a modular monolith can contain slices, and a slice can contain a hexagon. Choose per level: **between** areas, then **inside** each area. Judgement unless linked.

| | Best when | What it costs | How it fails | Cheapest form |
| --- | --- | --- | --- | --- |
| **Feature folders, one project** | One team, storage-heavy | Discipline about sharing | A `Common` folder that everything uses | Folder per feature, ORM in the handler |
| **Layers** (UI, logic, data) | Small app, team knows it | Every change crosses all layers | Huge services, pass-through methods | Three folders, not three projects |
| **Vertical slices** | Many different operations, reads unlike writes | Some repetition; judgement on when to extract | Rules copied and drifting; one base handler for all | One file per operation |
| **Modular monolith** | Several business areas, one deployable | Contracts; care with transactions and reports | Modules joined through shared tables | Folder per module, `Contracts` folder, one rule check |
| **Clean / onion / hexagonal** | Rich rules, several entry points, replaceable outside systems | Mapping, interfaces, projects | Empty domain wrapped in ceremony | One core folder without framework types; interfaces only at slow or replaceable edges |
| **Services** | Teams that must release alone; proven different needs | Network, versions, tracing, eventual consistency | Services that release together | Extract one, keep the rest |

## Between areas

Group by business capability first. [Fowler on layering](https://martinfowler.com/bliki/PresentationDomainDataLayering.html): presentation, domain and data suit the top level of small systems; as a system grows, the top level should be business areas with layers inside.

Test: read the folder names aloud. "Ordering, Catalogue, Billing" describes a business. "Controllers, Services, Repositories" describes a framework.

## Inside an area

- **Reads** rarely need a model: query to response shape, in one place, with paging.
- **Simple writes**: validate, load, change, save, in one handler.
- **Rule-heavy writes**: load an aggregate, call a method that enforces the rule, save. → `domain`
- **Outside systems**: an interface owned by the area and named after its need (`IReceiptSender`), not after the vendor.

These may differ between operations of one module. Forcing reads through the write model is a common reason why layered code is slow and hard to change.

## Count before you decide

For "add an optional field to a product and show it", files you would edit:

| Style | Files |
| --- | --- |
| Feature folder or slice, response projected in the query | entity, configuration, migration, request, handler, client type, screen: about 7 |
| Four projects, repository, mediator, mapper | the same, plus command, DTO, mapping profile, repository or specification, controller: about 12 |

The difference is paid on every change. It buys something only when each extra piece has a job: a second implementation, one home for a rule, a boundary that a check defends. Count the real files in the project at hand; these are only typical.

## Pieces to justify one at a time

| Piece | Earns its place when | Otherwise |
| --- | --- | --- |
| Mediator library | The same steps must run for HTTP, queue and scheduled entry points | Call the handler; use the host's filters |
| Repository over an ORM | It enforces a scope or a loading rule that must not be forgotten | Use the ORM |
| Mapping library | Hundreds of same-shaped pairs | Write the projection; the compiler checks it |
| Interface | Second implementation, slow or paid outside system, module boundary | Use the class |
| Separate project | The compiler must refuse a reference, or a separate deployment | Folder plus a rule check |
| Domain events in process | Several independent reactions, order irrelevant | Call the method |

[Microsoft's EF Core testing guidance](https://learn.microsoft.com/en-us/ef/core/testing/choosing-a-testing-strategy) recommends testing against the real database system and calls a repository layer a significant cost. "We need repositories for unit tests" is therefore weak by itself.
