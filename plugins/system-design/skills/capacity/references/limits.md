# What is full first

Follow one heavy request and fill a row for each resource it touches. The smallest "users it carries" is the capacity of the system.

| Resource | Where the limit is written | Arithmetic | What people miss |
| --- | --- | --- | --- |
| App CPU | Load test, metrics | peak rps ÷ measured rps per instance ÷ 0.6 | Background jobs share the machine |
| Threads or event loop | Runtime metrics | rps × latency = requests in progress | A slow supplier fills it with waiting, at low CPU |
| App memory | Container limit | base + in-progress requests × payload | Reports and image work, a few at once |
| Pool of database connections | Connection string | rps × seconds a connection is held | It is held for the whole transaction, network calls included |
| Connections of the database | Server setting | instances × pool, plus jobs, tools and the old version during a deployment | Autoscaling multiplies it |
| Database CPU and reads | Metrics | cost of the ten most expensive queries × frequency | One report outweighs a thousand page views |
| Row locks | Wait statistics | 1 ÷ time the lock is held = changes per second of that row | A counter, stock row or running number that everyone updates |
| Queue consumers | Consumer settings | consumers ÷ seconds per message | Ordered groups are worked one at a time |
| Supplier quota | Contract, response headers | calls per request × rps, summed over all instances | Retries count; so do staging and scripts |
| Disk and logs | Volume size | bytes per request × requests × days kept | The log fills the disk before the data does |

## Defaults that collide

Checked in December 2026 on the linked pages. Read the value in your own system before relying on one.

- A pool holds up to 100 connections by default in [Microsoft.Data.SqlClient](https://learn.microsoft.com/en-us/dotnet/api/microsoft.data.sqlclient.sqlconnection.connectionstring) and in [Npgsql](https://www.npgsql.org/doc/connection-string-parameters.html), per process and per distinct connection string.
- PostgreSQL usually starts with [`max_connections` at 100, three of them reserved](https://www.postgresql.org/docs/current/runtime-config-connection.html). So **one** .NET instance with default settings can ask for more than the server gives. Raising the limit costs memory and needs a restart; a small pool, or a pooler in front, is the usual answer.
- SQL Server allows up to [32,767 connections](https://learn.microsoft.com/en-us/sql/database-engine/configure-windows/configure-the-user-connections-server-configuration-option). There, workers and memory run out long before; a hosted plan may set a much lower limit.
- `HttpClient` waits [100 seconds](https://learn.microsoft.com/en-us/dotnet/api/system.net.http.httpclient.timeout) by default. At 20 rps one silent supplier holds 2,000 requests.

## Sizing a pool

Connections needed = rps on this instance × seconds held. 100 rps × 0.02 s = 2 in use on average; 10 to 20 leave room for bursts. If the pool is empty while the database is idle, look for connections held during calls to other systems. A larger pool in front of a full database makes the queue invisible and the database slower.

## Reading a measurement

- Utilisation above about 70% means the waiting time rises steeply. Treat it as full.
- CPU low and latency high: something waits. Look at locks, pools and suppliers.
- Capacity in requests per second is valid only for the same mix. [Google's chapter on overload](https://sre.google/sre-book/handling-overload/) advises measuring the resource, mostly CPU, because the cost of a request drifts with clients and versions.
- One very large tenant can be the mix. Look at the top ten customers separately.

## Worked example

A shop expects an advert seen by 300,000 people; 2% open the site within ten minutes, 8 dynamic requests each.

- 300,000 × 0.02 × 8 ÷ 600 s = 80 rps, and the first minute may carry a third of it: 6,000 × 8 ÷ 3 ÷ 60 ≈ 270 rps.
- Yesterday's 60 rps took 85% of database CPU, so the end is near 70 rps. App servers were at 20%.
- Full first: the database, at a quarter of the need. More app servers would make it worse.
- Next step: the ten most expensive queries, then a cached landing page and product list, since the advert leads everyone to the same few pages. Checkout stays uncached and gets its own limit.
- Origin: reach from the media plan; 2% and "a third" are assumptions A-01 and A-02, to be confirmed by marketing.
