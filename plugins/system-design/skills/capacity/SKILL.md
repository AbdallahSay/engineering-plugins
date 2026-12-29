---
name: capacity
description: 'Load this before saying whether a system can carry a load, choosing server counts or sizes, or planning growth: peaks, bottleneck, connection limits, headroom, next step. Triggers: "will it handle", "how many servers", "we expect a spike", "what breaks first", "هيستحمل؟", "محتاج كام سيرفر", "ضغط الإعلان".'
argument-hint: "[system and expected load]"
---

# Capacity

Goal: name what is full first, at what load, and the cheapest next step. Reply in the user's language. Lead with the answer and keep it short: this page is a checklist for you, not an outline for the reply.

Neighbours: measuring with a tool is `testing:load`; choosing parts is the `design` skill; running costs and server settings belong to `operations`.

## Procedure

1. **Read before calculating.** Instance count and limits, pool sizes, database limits, supplier quotas, and any real measurement. Read versions and settings from the system or its configuration, not from memory.
2. **Shape the demand.** Which event, how many people, within how many minutes? An advert, a salary day or an exam result compresses a day into ten minutes; a daily average hides that. Count the requests one visit really causes, including polling and images that miss the CDN.
3. **Calculate:** `node "${CLAUDE_PLUGIN_ROOT}/scripts/estimate.mjs" --help`. Paste the command into the document. It prints which inputs were guesses.
4. **Find what is full.** Walk one heavy request through every resource. → `references/limits.md`
5. **Subtract the bad day.** One instance or zone lost, a deployment running, caches cold, a backlog to clear.
6. **Choose the next step only**, with the number that triggers it. → `references/growth.md`
7. **Turn the estimate into a test.** State the load, the pass limit and what must be watched, and hand it to `testing:load`.

If the numbers are missing, give the formula, the range and what to measure this week. Do not fill the gap with a likely figure.

## Mistakes to expect here

- SD-18 arithmetic in the head: per day read as per second.
- SD-19 pools and quotas multiplied by the instance count, forgotten.
- SD-15 more app servers in front of a full database.
- SD-02 the peak factor was a guess and is now a fact.
- SD-32 the load is survived, the backlog afterwards is not.
- SD-45 "it will hold" without a measurement.

Explanations are in the `ai-pitfalls` skill.

## Output

Demand with its origin · the full resource and its limit · load at which it is reached · headroom after losing one unit · next step and its trigger · what was not measured.

## Prove it

- Every figure comes from a command, a configuration line or a measurement with a date.
- The estimate is compared with one real point: "yesterday 60 rps took 85% of database CPU, so about 70 rps is the end without changes". If estimate and measurement differ by more than about three times, find the reason before using either.
- If a load test contradicts the estimate, the test wins and the document changes.
- Until the test ran, the sentence is "the arithmetic allows …; not measured". Never confirm capacity to someone who will announce it on the basis of an estimate.
