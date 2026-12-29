---
name: caching
description: Load this before adding, changing or debugging a cache in server code - HybridCache, IMemoryCache, Redis, output caching, Cache-Control and CDN rules, invalidation, stampedes, stale or mixed-up data. Triggers - "cache this", "Redis", "stale data", "still shows the old value", "شغل كاش", "البيانات القديمة لسه ظاهرة", "لازم أعمل restart".
argument-hint: "[what to cache or symptom]"
---
# Caching

Answer in the user's language; code and identifiers in English. Lead with the answer and keep it short: this page is a checklist for you, not an outline for the reply.

## First: is a cache the answer?

A cache adds a second truth. Measure first: which request, how slow, how often, how much of it is the query? An index or a smaller result often makes the cache unnecessary (`database`). Say so when it is the better answer.

Then read which cache the project has and its version, and how many instances run. Decide on paper:

1. **Who may see it?** Everyone, one tenant, one user, one role. That is the key.
2. **How old may it be?** Ask the owner; a number, not "fresh".
3. **What changes it?** List every writer, also imports, jobs and manual SQL.
4. **What if the cache is empty or down?** The database must survive that moment.

## Which layer

| Situation | Use |
|---|---|
| same public response for everybody | HTTP headers and CDN, then output caching |
| expensive object used in many requests | `HybridCache` |
| small, rarely changed reference data, one process | in-memory with expiry and size limit |
| several instances must agree at once | do not cache, or accept a few seconds |
| the value decides about money, stock or permission | read the truth at the moment of the decision |
| one user's private page | `Cache-Control: private, no-store` |

## Rules

- Keys are built in one function that takes tenant, language, role and a format version as parameters.
- Every entry has an absolute expiry, even with invalidation: it is the net below forgotten writers.
- Invalidate after the commit, never before.
- Never cache failures as if they were data. "Not found" only briefly and on purpose.
- Cached objects are read-only and are your own small types, not tracked entities.
- Output and CDN caching is off unless switched on for a route.

## Most likely mistakes here

BE-36 key forgets tenant or language · BE-37 no invalidation, or only on this server · BE-38 private data in a shared cache · BE-39 dictionary that grows · BE-05 `UseOutputCache` missing · BE-10 empty list from an outage cached. Details: skill `ai-pitfalls`.

## References

- `references/design.md`: keys, times, invalidation, stampedes, failure
- `references/dotnet-http.md`: HybridCache, output caching, HTTP headers, Redis

## Prove it

1. Hit: two reads, one query. Count in the log or a test, do not guess.
2. Change through the real write path, then read through the public address: new value within the promised time.
3. Two tenants, two languages, two users: each gets its own. Sample: `../ai-pitfalls/references/control-tests.md`.
4. 50 parallel first reads: how many queries?
5. Empty or stop the cache: slower, but working.
6. Numbers before and after with the same load. Without them do not say "faster".

With several instances, step 2 must be read from an instance that did not do the write. If you have only one, say this is **not verified**.
