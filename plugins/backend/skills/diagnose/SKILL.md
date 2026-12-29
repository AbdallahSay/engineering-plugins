---
name: diagnose
description: Load this when a server is slow, hangs, leaks memory, times out, returns 500 or 502, or fails only in production, and before any performance change. Evidence first, then the fix - counters, traces, dumps, load tests. Triggers - "API is slow", "timeouts", "memory leak", "502", "only in production", "السيرفر بطيء", "بيهنج", "الميموري بتزيد".
argument-hint: "[symptom]"
---
# Diagnose a server

Answer in the user's language; code and identifiers in English. Lead with the answer and keep it short: this page is a checklist for you, not an outline for the reply.

## If it is happening now

**Restore service first, but take the evidence with you.** Two minutes for a stack or counter snapshot, then roll back, restart or switch the feature off. Those actions, and anything on production, need the owner's yes. A restart without a snapshot destroys the proof and the problem returns.

## Procedure

1. **State the symptom in numbers:** what, since when, for whom, how often, compared with before. "Slow" is not a symptom; "p95 of `/orders` went from 200 ms to 6 s at 14:00" is.
2. **What changed?** Deployment, configuration, data volume, traffic, certificate, a provider. Most incidents follow a change.
3. **Where does the time go?** Follow one slow request through a trace. Without traces, log the time at three points. Waiting and working are different problems.
4. **One hypothesis, one test** that could prove it wrong, best one whose result separates two causes. Write down what you expect before looking.
5. **Fix the cause, then repeat the same measurement.**
6. **Make it visible next time:** an alert or a test.

## Quick split

| CPU | Threads or loop | Probably | Read |
|---|---|---|---|
| low | thread count climbs, queue grows | blocked threads | `references/latency.md` |
| low | normal | waiting: database, provider, lock, connection pool | `references/latency.md` |
| high | normal | hot code, serialisation, garbage collection | `references/memory-cpu.md` |
| any | memory grows and does not return | leak or unlimited cache | `references/memory-cpu.md` |
| any | process disappears | out of memory, unhandled exception, probe kills it | `references/memory-cpu.md` |
| fine in our numbers | users complain | proxy, network, payload, browser | `references/latency.md` |

Only in production? Compare: environment name, data size, concurrency, culture and time zone, proxy headers, number of instances, limits of the container.

## Handover

**Expects** an `incident`: start and end, who was affected, what is known, what is not known, next update. Test the start time first, against logs or metrics; it is often the time of the first complaint. Do not turn "not known" into a cause: ask for the missing part. **Hands on** the cause with its measurement, the open hypotheses, and the fix for `review`.

## Most likely mistakes here

BE-46 raising the limit that complained · BE-47 optimising without numbers · BE-25 blocking calls overlooked · BE-11 the swallowed exception that hides the cause · BE-50 fixing five suspicions at once, so nobody knows which one helped. Details: skill `ai-pitfalls`.

## References

- `references/latency.md`: thread starvation, pools, locks, slow dependencies, 502 and 504
- `references/memory-cpu.md`: leaks, dumps, garbage collection, CPU profiles, vanished processes
- `references/tools.md`: commands for .NET, Node and Linux, with their risks
- `references/performance-work.md`: load tests, targets, what usually pays off

## Prove it

- Show the measurement that identifies the cause, not only the symptom. "It went away" is not a cause.
- Same measurement, same load, before and after; several runs, percentiles instead of averages.
- Reproduce the failure in a test, or say why that is not possible.
- If evidence is missing, answer with ranked hypotheses and the one command that separates the first two. Do not present a guess as a finding.
- Dumps, traces and logs contain customer data and secrets: never upload or paste them.
