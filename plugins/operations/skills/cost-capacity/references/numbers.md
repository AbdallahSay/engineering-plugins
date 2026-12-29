# From customers to numbers

## Requests
People do not arrive evenly. Take the busiest hour from the log. Without a log, state an assumption, for example that the busiest hour has a fifth of the day.

Example (all figures invented to show the way): 200 restaurants, 150 menu views a day each, 12 requests a view.
- 200 × 150 = 30,000 views a day; × 12 = 360,000 requests.
- Busiest hour 20%: 72,000 requests, 20 per second.
- Peak within the hour, factor 3: 60 per second. Most are images and scripts, which Nginx or a CDN answers. Pages and API: perhaps 2 of 12, so 10 per second.

That is little for one machine if a page costs 50 ms of processor time: 10 × 0.05 = half a core. So the question becomes: *does* it cost 50 ms? Measure that one figure.

"Users" is not a unit. 1,000 registered users may be 3 at the same moment. Ask which one is meant.

## Work in progress
Requests in progress = requests per second × seconds each. 10 per second at 0.2 s are 2 in progress; at 5 s (a slow outside service) 50, and now the connection pool is empty. This law of Little explains why one slow dependency brings down a system with few visitors: limit waiting time.

## Storage
| | Per customer | Growth a year |
|---|---|---|
| Database | measure: size ÷ customers | with orders or history |
| Uploads | number × size × versions made of each | |
| Backups | full copies × changes kept | often larger than the data |
| Logs | bytes per request × requests × days | |

## Traffic out
Views × size of a view. 900,000 views a month × 1.5 MB = 1.35 TB. Providers differ here more than in the price of machines: some include terabytes, others charge each gigabyte. Compressed pictures and long browser caching save more than a smaller server.

## Cost per customer
1. Fixed: machine, database, monitoring, domain, backup storage.
2. Grows with customers: storage, traffic, SMS, mail, payment fees.
3. **Hours**: patches, night faults, support. For a small team the largest line, and the one usually left out. Two hours a month at an honest hourly rate may cost more than the server.

(Fixed ÷ paying customers) + variable per customer = cost per customer. Show it for today, for twice as many and for half. Prices to customers are decided with `business`.

Also list steps: which number of customers forces the next plan? A step at 100 customers changes the price of the 101st.

## Surprises on the bill
Traffic between regions; storage of old snapshots; addresses and disks of deleted machines; logs charged by volume; a test environment left on; build minutes; a crawler that calls functions; free credit that ended. Set an alert at 50% and 80% of the budget. On most platforms the alert *reports* and does not stop anything: check whether a hard limit exists, and what it switches off when reached.

## Measure
In a test environment, with data of realistic size. A table with 100 rows proves nothing about one with a million.
1. One route at a time, first the one that matters most, with a mix of customers rather than one address that is cached.
2. Raise slowly: 1, 5, 10, 20… requests per second, some minutes each. Watch time of the slowest 5%, errors, processor, memory, database connections.
3. Where time climbs while throughput stays the same, that is the limit. Which resource is full? Note it.
4. Hold 70% of it for an hour: memory leaks and full pools show late.
5. Send from another machine; otherwise you measure the sender.

A sender that waits for each answer slows down together with the server and hides the problem. Choose a tool or mode with a fixed arrival rate, such as the arrival-rate executors of [k6](https://grafana.com/docs/k6/latest/using-k6/scenarios/concepts/open-vs-closed/).

Outside services (payment, mail) are replaced by local substitutes in the test. Agree on a stop: error rate, time, and a person who watches.

## How much spare
Usual load below half of the measured limit is a simple start: room for a peak, for a release with two instances, and for the time you need to react. Professional judgement; a system with sharp peaks (Ramadan evenings, a sale) needs more, and a rehearsal before the date.
