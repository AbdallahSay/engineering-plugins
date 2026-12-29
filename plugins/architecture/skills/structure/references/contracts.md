# Contracts between modules

## What a contract contains

Operations named after the caller's need, simple request and response types, identifiers, and the events the module promises. Never entities, ORM types, `IQueryable`, framework request objects or exceptions from inside.

```csharp
// Catalogue/Contracts/ICatalogue.cs - the only public types of the module
namespace Shop.Catalogue.Contracts;

public interface ICatalogue
{
    // Batch by design: a list screen must not cause one call per row.
    // Unknown IDs are absent from the result. Data is current, not cached.
    Task<IReadOnlyDictionary<Guid, SellableProduct>> GetSellableAsync(
        IReadOnlyCollection<Guid> productIds, CancellationToken ct);
}

public sealed record SellableProduct(Guid Id, string Name, decimal UnitPrice, string Currency);
```

## Which form of communication

| Need | Use | Watch for |
| --- | --- | --- |
| An answer now | Direct call to the contract, in process | Cycles; calls per row |
| Others react, and the first operation must not fail with them | Event **after** commit, through an outbox if losing it matters | Handlers run twice; order not guaranteed |
| Both must succeed or fail together | One module, or one shared transaction as a written exception | See below |
| A copy for fast or independent reads | Event-fed table in the reader | Visible staleness; a way to rebuild it |

Default by [Grzybek's comparison](https://www.kamilgrzybek.com/blog/posts/modular-monolith-integration-styles): a direct call when the answer must be right now, messages when independence matters more than freshness, shared tables only where nobody cares about modules.

In-process events inside the same transaction are ordinary calls that are harder to follow. That is fine when the reactions are truly part of the operation; say so and let a failure roll everything back. What breaks systems is not knowing which of the two you have (AR-46). Delivery between processes: `system-design:design`. Code of an outbox or worker: `backend`.

## Avoiding cycles

Ordering calls Catalogue, and Catalogue wants to know whether a product has open orders. Choose one:

1. **Move the question up**: the endpoint or a small coordinator asks both.
2. **Turn it around**: Ordering publishes "order placed"; Catalogue stores what it needs.
3. **Let the needing side own the interface**: Catalogue declares `IProductUsage` in its contract, Ordering implements it, the composition root connects them. The reference then points only from Ordering to Catalogue.
4. **Merge**, if this happens for every feature.

Moving both sides' types into `Shared` silences the compiler and keeps the cycle (AR-08).

## Transactions across modules

Default: one operation changes one module. When two must change together:

- First ask whether the boundary is wrong.
- On one database, several `DbContext` instances can join one transaction if they share the connection ([documentation](https://learn.microsoft.com/en-us/ef/core/saving/transactions)). Cheap and legitimate, but it ties the modules to one database: write it down as a named exception.

```csharp
await using var tx = await orders.Database.BeginTransactionAsync(ct);
await stock.Database.UseTransactionAsync(tx.GetDbTransaction(), ct);   // same DbConnection required
await orders.SaveChangesAsync(ct);
await stock.SaveChangesAsync(ct);
await tx.CommitAsync(ct);
```

- Two `SaveChangesAsync` calls in a row without this are **not** a transaction. Tested: when the second fails, the first row stays (AR-14). With a retrying execution strategy, the whole block must run inside the strategy.

## Database rules

- One schema or table prefix per module; only the owner writes and migrates it.
- Foreign keys across modules, inside one database, are a fair trade: they protect integrity and make later extraction harder. Decide once. If you drop them, name what replaces them.
- To keep the integrity without a column of another module in your table, put the pair into a small link table owned by the module that needs the relation.
- Cascade delete must not cross a module border. If one module may forbid a deletion in another (the address is still used by billing), the owner declares a question such as `IAddressUsage` and asks every implementation before deleting.
- The tenant key stays in every table, whichever way you decide.

## Changing a contract

Inside one deployable: change both sides in one commit. No versions, no `V2` types. As soon as a second deployable uses it, or messages wait in a queue: add, move the callers, remove. Never rename in place.

## Smells

- A response with thirty optional fields: several callers with different needs. Give each an operation.
- The contract mirrors the tables (`GetById`, `GetAll`, `Update`): it exposes storage, not a capability.
- The caller reads a status and then decides: the rule lives on the wrong side.
- A boolean parameter that selects behaviour for one caller.
- Everything is public "to be safe": the internals are now the contract.
