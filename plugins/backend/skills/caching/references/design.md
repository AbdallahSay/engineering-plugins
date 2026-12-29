# Cache design

## Keys

`{what}:{format version}:{tenant}:{language}:{id}`: for example `menu:v3:6f1c…:ar:42`.

- List all inputs of the function, also hidden ones: current user, culture, time zone, currency, feature flags, preview mode. Put each in the key or show it has no influence.
- Raise the format version when the cached type changes. During a deployment and after a rollback, old and new code read the same store.
- Do not build keys from raw user input: endless different keys fill the memory, and a separator inside a value can imitate another key. Validate first, or hash.
- Normalise: `AR`, `ar` and `ar-EG` should not be three entries unless they differ.

## Times

| Data | Start value (judgement) |
|---|---|
| public content with invalidation | 5 to 30 min shared, 15 to 60 s in process memory |
| reference data | hours |
| "not found" | 10 to 60 s |
| result of an external provider | as its terms allow |
| permissions | not, or seconds: it is the time a removed employee still has access |

Add some random spread (about 10%) when many entries are created together, or they expire together.

## Invalidation

1. **Expiry only:** simplest. Right when the owner accepts the age.
2. **Delete after commit:** the writer removes the key or tag. Delete, do not write the new value: two writers can finish in the wrong order.
3. **Version in the key:** `menu:v3:{tenant}:{menuVersion}`. The version comes from a cheap read; old entries simply die out. No race and works on every instance, at the price of one small query.
4. **Event to all instances:** needed for in-process copies; messages can be lost, so keep a short expiry too.

**The race that remains:** reader misses and reads the old value → writer commits and deletes → reader stores the old value. It stays until expiry. A short expiry bounds it; versions in the key avoid it.

**Delete before commit is wrong:** another reader fills the cache with the old value before the commit.

**What if deletion fails after the commit?** Log it and rely on expiry, or send the deletion through the outbox. Do not fail the user's request, which has already succeeded.

Forgotten writers are the usual reason for "it still shows the old value": bulk updates that skip interceptors, imports, another service, somebody with a SQL tool.

## Failures: cache them or not?

Sources disagree. Amazon stores an error or "not found" briefly, so that a sick source is not bombarded; other guides say never store errors. What decides: store it only as an explicit failure that callers see as a failure, for seconds. An error stored as an empty list is wrong in both views.

A second good option is two ages: after the soft one, try to renew; if that fails, serve the old value until the hard one ([AWS on caching](https://aws.amazon.com/builders-library/caching-challenges-and-strategies/)).

## Stampede

One popular entry expires, 200 requests compute it at once, the database falls over. Remedies: one computation per key (`HybridCache` does it within a process), refresh in the background before expiry, serve the old value for some seconds while one request renews it. `IMemoryCache.GetOrCreateAsync` does **not** protect: measured, 20 parallel calls ran the factory 20 times.

Several instances still compute once each. That is fine for ten instances.

## When the cache is down or empty

- Reads go to the source with a limit on concurrency. Test this: the database often cannot carry the full load any more.
- Run a load test with the cache switched off. A 90% hit rate means ten times the load on the day it is empty, and slow answers can prevent it from ever filling again ([metastable failures](https://sigops.org/s/conferences/hotos/2021/papers/hotos21-s11-bronson.pdf)). Then shed load; do not add retries.
- Short timeouts to the cache (some 100 ms). A cache that answers after 5 s is worse than none.
- After a deployment the in-process part is empty. Deploy instance by instance.
- Do not put anything into a cache that exists nowhere else. Sessions, locks and counters in Redis are data, not cache: they need persistence and an eviction policy that does not remove them.

## Do not cache

- What is used for the decision to charge, reserve or allow.
- Results that depend on a user, in a shared layer.
- Tracked entities or anything holding a connection or service.
- Queries that are fast already. A primary-key read costs about as much as a Redis round trip.
- Whole lists with every filter combination: many keys, hit rate near zero.

## Measure

Hit rate per kind of key, number and size of entries, evictions, time to fill, age of served values. A hit rate below roughly 50% with cheap fills suggests removing the cache (judgement).
