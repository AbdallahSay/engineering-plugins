# Estimation

Estimates decide the shape of the design, so round hard and show the inputs. A wrong assumption someone can see is better than a precise number nobody can check.

## Formulas

- Average rps = daily active users × actions per user ÷ 86,400
- Peak rps = average × peak factor. Use 3 to 5 with no data; use the real ratio if you have logs. Sales, salary days and Ramadan evenings can be far higher.
- Storage = writes per day × bytes per record × retention days × replicas × 1.5 for indexes and overhead
- Bandwidth = rps × payload
- Concurrency = rps × latency in seconds (Little's law). 500 rps at 200 ms is 100 requests in flight. This sizes thread pools and connection pools.
- Instances = peak rps ÷ measured rps per instance ÷ target utilisation (0.6), plus one or more spare for failure
- Working set = the hot fraction of the data. If it fits in memory, many problems disappear.

## Order-of-magnitude latency

| Operation | Roughly |
| --- | --- |
| Main memory read | 100 ns |
| SSD random read | 100 µs |
| Round trip in one zone | 0.5 ms |
| Round trip between zones, same region | 1–2 ms |
| Indexed query, warm cache | 1 ms |
| Round trip between continents | 100–200 ms |

So: a page making 50 sequential database calls has a design problem, and nothing makes a cross-continent synchronous write fast.

## Order-of-magnitude capacity

Rough and workload-dependent. Measure before committing.

| Component | One decent node |
| --- | --- |
| App server, I/O-bound JSON API | 1,000s rps |
| Relational database, simple indexed reads | 10,000s per second |
| Relational database, small transactions | 1,000s per second |
| In-memory cache | 100,000s ops per second |
| Log-based broker | 100,000s small messages per second |

Most business systems peak under 1,000 rps. One relational database with a replica handles that. Say so, and spend the effort on correctness.

## Tail latency

- Use percentiles, never averages.
- Fan-out multiplies the tail. If one call is slow 1% of the time, a request that waits for 100 of them is slow 63% of the time (1 − 0.99¹⁰⁰).
- Load generators that wait for each response hide stalls (coordinated omission). Use an open-model generator with a constant arrival rate.
- Latency climbs steeply as utilisation passes about 70–80%. Plan headroom.
