# Workload and k6

Based on the k6 documentation (k6 2.x, December 2026). The script was checked for syntax only, not run.

## From visitors to requests

Use logs when they exist. Otherwise show the arithmetic:

```text
Assumed: 300 restaurants x 80 visits a day = 24,000 visits
Assumed: 25% of them in the busiest hour   = 6,000 an hour = 1.7 a second
Bursts inside the hour, factor 3            = 5 visits a second
Each visit: 1 page + 1 API call             = 10 requests a second (images come from the CDN)
Room for growth x4                          = 40 requests a second
```

The person who runs the business can correct "80 visits", not "40 requests a second".

## Open or closed

| | Open model | Closed model |
| --- | --- | --- |
| k6 executors | `constant-arrival-rate`, `ramping-arrival-rate` | `constant-vus`, `ramping-vus` |
| Fits | Public pages, APIs: people arrive whether or not the server is slow | Fixed number of workers, queue consumers, call-centre screens |
| Trap | Needs enough `maxVUs`; watch `dropped_iterations` | A slow server receives fewer requests, so slowness hides itself ([k6 docs](https://grafana.com/docs/k6/latest/using-k6/scenarios/concepts/open-vs-closed/)) |

How large the error can be: a server that answers in 1 ms and then stalls for 100 seconds shows a p99 of 1 ms to a tool that waits for each answer, because it records one bad request instead of 10,000 waiting ones ([notes on Gil Tene's workshop](https://bravenewgeek.com/everything-you-know-about-latency-is-wrong/)). Such numbers can't even compare two versions: a real improvement may look worse.

## Kinds of runs

| Run | Shape | Answers |
| --- | --- | --- |
| Smoke | 1 user, 1 minute | Is the script right? |
| Load | Expected peak, 10 to 30 minutes | Do we meet the target? |
| Stress | Steps upwards until it breaks | Where is the limit, and does it recover? |
| Spike | Sudden jump | Cold caches, scaling delay, queue growth |
| Soak | Normal load for hours | Leaks, full disks, pool exhaustion |

## Script

```javascript
import http from 'k6/http';
import { check } from 'k6';

const base = __ENV.BASE_URL;                       // no default: the target must be chosen
if (!base) throw new Error('Set BASE_URL to a system you are allowed to load');

export const options = {
  scenarios: {
    menu: { executor: 'ramping-arrival-rate', startRate: 5, timeUnit: '1s', preAllocatedVUs: 50, maxVUs: 200,
      stages: [{ target: 40, duration: '2m' }, { target: 40, duration: '10m' }, { target: 0, duration: '1m' }] },
  },
  thresholds: {
    http_req_failed: ['rate<0.01'],
    'http_req_duration{name:menu}': ['p(95)<500', 'p(99)<1000'],
    checks: ['rate>0.99'],                         // checks alone never fail a run
    dropped_iterations: ['count==0'],
  },
};

const slugs = JSON.parse(open('./slugs.json'));    // many different menus, or you only test a cache

export default function () {
  const slug = slugs[Math.floor(Math.random() * slugs.length)];
  const res = http.get(`${base}/m/${slug}`, { tags: { name: 'menu' } });
  check(res, { 'status is 200': r => r.status === 200, 'shows the menu': r => r.body.includes('data-menu-item') });
}
```

A missed threshold gives a non-zero exit code; a failed check alone doesn't ([docs](https://grafana.com/docs/k6/latest/using-k6/thresholds/)). Writing the same metric name twice in `thresholds` silently keeps only the last one.

## Reading results

- Percentiles and the maximum, not averages. A visit with 200 requests avoids everything slower than p95 with a chance of 0.95^200, about 0.004%. For users, p95 of single requests is nearly the best case; choose p99 or higher when a page makes many calls.
- Never average percentiles from several runs or machines.
- Separate kinds of requests by tag: a fast health check hides a slow report.
- Rising latency at constant load means that a queue grows: already past the limit.
- High latency with low CPU means waiting: locks, connection pool, outside calls.

## Several tenants and caches

Spread the load as in reality: one big tenant, many small. Test cache hits and misses separately. Check after the run that answers belonged to the right tenant: mix-ups appear under parallel load and nowhere else.

## In CI

A short run on a shared runner is too noisy for tight limits. Use it to catch large regressions and broken scripts; keep real measurements on a fixed machine, at night or before a release. A functional suite doesn't see resource use: one published outage came from a pattern that exhausted the CPU while [all tests passed](https://blog.cloudflare.com/details-of-the-cloudflare-outage-on-july-2-2019/). Give expensive operations (search, patterns from users, imports) a test with a worst-case input and a time or work limit.

NBomber (.NET) [needs a paid licence for organisations](https://nbomber.com/docs/getting-started/license/). k6 is AGPL-3.0.
