# Growing in the right order

Take the first step that solves the measured limit, and write down the number that triggers the next one. Later steps cost more, and they stay.

| Full resource | First | Then | Last |
| --- | --- | --- | --- |
| Database CPU or reads | The expensive queries and indexes | Larger machine; cache what may be old | Read replicas; move one workload out; shard |
| Database writes or locks | Shorter transactions, batches, no hot row | Larger machine, faster disk | Partition; split by tenant |
| App CPU | Profile one hot path | More instances | Move heavy work to workers |
| Requests that wait for a supplier | Timeout, separate pool per supplier | Take it out of the request, through a queue | Second supplier |
| Queue is always behind | Faster handler, batches | More consumers, up to the ordering limit | Split the queue by kind or customer |
| Bandwidth and images | Right sizes, long cache times, CDN | | |

## Before anything becomes distributed

Ask what one machine does when used well. A [paper from 2015](https://www.usenix.org/system/files/conference/hotos15/hotos15-paper-mcsherry.pdf) compared published cluster results on graph problems with a careful program on a single thread; several clusters with 128 cores were slower. The point is not that clusters are useless but that "it scales" says nothing about how fast it is. Compare with the simple version first.

Prefer the larger machine while it exists, costs less than an engineer's month, and its restart fits your downtime target. It changes no code. Leave it when one machine is no longer enough, when its loss is unacceptable, or when the price climbs faster than the size.

## Headroom

- **Losing one of N.** Each unit runs at most at (N − 1) ÷ N of its tested limit: two at 50%, three at 66%. [AWS plans zones](https://builder.aws.com/content/3K9SiqiJ369TGkkGzqPM95BuYWI/static-stability-using-availability-zones) this way, with capacity already running, because starting machines during an outage may not work. `estimate --zones 3` does the arithmetic.
- **Autoscaling is for trends, not for jumps.** Starting takes minutes: detect, start, warm up. For a known event raise the count beforehand. Always set a maximum: the database behind it does not scale along.
- **Deployment** runs old and new together: count connections and memory for both.
- **Empty cache.** Can the database carry the load alone? If not, the cache is required capacity: it needs its own failure answer and a slow warm-up.

## After the peak

A queue that receives 50 and handles 60 per second clears a backlog of 100,000 in almost three hours. `estimate --backlog 100000 --arrive 50 --drain 60`. Decide beforehand:

- Is old work still wanted? A sign-in code after ten minutes is not; expire it.
- New first or old first? Live updates profit from new first, while orders that depend on each other must keep their sequence.
- One customer's million rows must not delay the rest: a separate queue or a share per customer. The [AWS article on backlogs](https://aws.amazon.com/builders-library/avoiding-insurmountable-queue-backlogs/) moves excess and old messages aside for exactly this.
- Watch the **age** of messages at their first attempt. Depth alone does not say whether anybody is waiting.

## Limits on purpose

Decide who is refused when it is too much, before chance decides. A cheap order: limit per customer; limit on work in progress for expensive operations; then refuse the least important kind of request first. [Stripe](https://stripe.com/blog/rate-limiters) started new limiters in observe-only mode, could switch each off, and let requests through when the limiter itself broke. Letting requests through is wrong for limits that protect sign-in or money; decide it for each.

## Money

Calculate cost per order or per active customer at today's load and at ten times. Usual surprises: traffic between zones and out of the cloud, log and metric volume, idle standby machines, per-request prices of managed parts. Prices change: take them from the vendor's calculator on the day and write the date.

## The sentence to leave behind

"Good to about 250 rps, limited by database CPU (measured 14 March at 180 rps, 70%). At 200 rps in a normal week: move reports to a replica." Numbers in this sentence are an example.
