# When and how to grow

## Order
1. **Remove waste.** Missing index, a query for each row, pictures of 5 MB, no caching of files that never change. Often ten times more room for nothing.
2. **Keep work away.** Browser and CDN caching for public pages, with care: never cache an answer that depends on the signed-in user, and include host and language in the key.
3. **Larger machine.** An afternoon, a restart, a known price. Good for a surprisingly long time.
4. **Separate the database** onto its own machine or a managed service. Now two failures are possible instead of one, and each query crosses a network: many small queries become slow.
5. **Second application server.** Only when 1–4 are done, or an outage of one machine costs more than all this.
6. **Anything more** (cluster, several regions, splitting the system) is a design question: `system-design`, with your measurements.

For each step, write: the limit measured, what this step raises it to, cost each month in money *and* hours, how to go back.

## Before the second server
- [ ] No state in memory or on local disk: sessions, uploads, Data Protection keys, locks, caches that must agree.
- [ ] Scheduled jobs run once, not once per server.
- [ ] The health address is honest, and something acts on it.
- [ ] Both versions can work at once on one database during a release.
- [ ] Logs from both are searchable in one place.
- [ ] One server alone carries the busiest hour. Otherwise the loss of one takes the other down, and you have doubled the chance of an outage.
- [ ] Database connections: pool size × instances stays under the database's limit.

Test it: switch one off at a busy time in the test environment.

## Signs to look again
| Sign | Then |
|---|---|
| busiest hour above half of the measured limit | plan the next step |
| slowest 5% grow over weeks at the same traffic | data grew: indexes, archive |
| disk full in under 60 days | storage plan |
| memory steadily above the budget | leak, or real need? |
| cost per customer rises | which line? |
| more than two hours a month on the machine | managed platform? |

## Kubernetes?
Not for one or two programs with a small team. Reasons that count: many services with different owners, need for automatic scaling measured in minutes, and at least one person who keeps clusters running as a real part of the job. "It is the standard" is not a reason. The way there stays open if programs are containers without local state.

## Too large
Capacity costs also when unused. If processor and memory at the busiest hour stay under a quarter for three months, a smaller machine may do. Check whether the plan allows going down: disks often cannot shrink.

## Protection when it is too much
Growth takes hours, overload takes seconds. Beforehand:
- limits for each visitor and customer (rules: `app-security`), with a clear answer and `Retry-After`;
- time limits on each outside call, and limits on work waiting;
- functions that may be switched off under load: reports, exports, search suggestions;
- a simple static page that Nginx can serve while the program is away.

After an overload, systems may stay down although the traffic is normal again, because retries keep them busy; researchers call this a [metastable failure](https://sigops.org/s/conferences/hotos/2021/papers/hotos21-s11-bronson.pdf). The way out is to reduce load for a while (let in part of the visitors, pause jobs), not to restart again and again.

## Leaving the cloud, or entering it
Stories in both directions are about companies with other sizes, contracts and people. Calculate with your own three largest lines, include hours, and count the move itself. A saving of 40 a month does not pay for two weeks of work.
