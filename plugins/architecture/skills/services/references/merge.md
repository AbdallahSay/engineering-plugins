# Merging services back

Merging is a normal step, not a defeat. A well-documented case is [Segment](https://www.twilio.com/en-us/blog/developers/best-practices/goodbye-microservices): more than 140 services, one per destination, each with its own repository and dependency versions. Shared libraries drifted apart, and much time went into keeping everything running. They moved the code into one service. They also named the price: weaker fault isolation, a less effective in-memory cache, and dependency upgrades that can affect several destinations at once.

They first made the tests independent of the outside world, with recorded traffic; without that, one application would have been as painful as many. They count 32 improvements to the shared libraries in the last service year, and 46 in the year after merging.

A [small review](https://arxiv.org/abs/2308.15281) of published returns found four cases, with cost named most often, then complexity, scaling, speed and organisation. Four cases show that it happens, not how often it is right.

## Merge when

- One team owns all of them, and they are released together anyway.
- A transaction runs through several of them, with compensation code nobody trusts.
- The network between them is a visible part of response time or incidents.
- Most requests touch all of them.

Don't merge when the split protects something real: another team, sensitive data with separate access, a part that crashes, or a very different load. Then repair the contract.

## Order of steps

1. **Put the code into one repository**, each service in its folder, builds unchanged. Keep history.
2. **Align versions** of runtime and packages. This is often the largest part; do it while everything still runs separately.
3. **Host both in one process** as modules: separate registration methods, separate route groups. Calls still go over the network. Watch for collisions: route paths, configuration keys, singletons, static state, background jobs that now run twice, middleware meant for only one of them.
4. **Replace the network call by the contract**, in process. Same interface, second implementation, then delete the client. Remove retries and compensation that existed only for the network, but only after checking what else they covered.
5. **Join the data** last and only if a transaction needs it: same server first, then the same schema or neighbouring ones.
6. **Turn off** the old deployment, DNS name, secrets, alerts and pipeline.

After step 3, `depmap.mjs` with a rules file keeps them modules. Without it, the merge ends as one ball.

## Traps

- **Events that used to be asynchronous** now run in the caller's request and transaction. Either keep the queue or decide it anew.
- **Different sign-in assumptions**: the inner service trusted its network. In one process, its endpoints are reachable from outside unless you say otherwise. Compare the endpoint inventory (`evolve`).
- **Memory and start-up**: caches add up; a slow initialiser now delays everything.
- **Time-outs disappear**: a slow internal call blocks the request instead of failing.
- **Two versions of one table or enum** that drifted: find the differences before joining.

## Report

Before and after: number of deployables, steps for one typical change, response time of the main request at the usual load, incidents in the following period. Say which of them you measured, and which you expect.
