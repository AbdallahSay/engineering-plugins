# Node.js servers

Checked against Node 24 (LTS).

## Traps

| Written | Problem | Instead |
|---|---|---|
| `fetch(url)` | waits up to 300 s for headers and again for the body | `signal: AbortSignal.any([req.signal, AbortSignal.timeout(5000)])`; in Express create the first signal from `res.on('close')` |
| `items.forEach(async …)` | nobody waits, errors become unhandled rejections | `for … of` with `await`, or a limited pool |
| `Promise.all` over 5,000 items | 5,000 connections at once | limit of about 10 at a time |
| `Promise.all` and one fails | the others go on unseen | `allSettled` when they have effects |
| `scryptSync`, `readFileSync`, large `JSON.parse`, bad regular expressions | the loop stops for every user | async version, worker thread, streaming, length limits |
| async handler in Express 4 | a rejection never reaches the error middleware | Express 5 forwards it; in 4 wrap handlers |
| error middleware with three parameters | Express treats it as normal middleware | exactly four: `(err, req, res, next)` |
| `process.on('uncaughtException', log)` | continues in an unknown state | log, stop accepting, exit with 1 |
| `response.ok` not checked | `fetch` does not reject on 500 | check, and read or cancel the body so the connection returns |
| `req.body.price * 1` | strings, arrays, `NaN` | a schema at the edge (zod, or the framework's own) |
| `as Order` on JSON | TypeScript checks nothing at run time | parse with a schema, derive the type |
| session or cache in a `Map` | grows, differs per process | bounded cache, or a shared store |

## Server limits

Defaults: whole request 300 s, headers 60 s, keep-alive 5 s, no limit for the handler. Behind a proxy that keeps connections open longer than Node, the proxy sometimes writes to a connection Node has just closed: rare 502s. Make `server.keepAliveTimeout` longer than the proxy's idle time, for example 65 s against 60 s. [Documented](https://nodejs.org/docs/latest-v24.x/api/http.html).

Limit the body: `express.json({ limit: '100kb' })`.

## Stopping

```js
const server = app.listen(port);
process.on('SIGTERM', () => {
  ready = false;                                   // the readiness route now answers 503
  setTimeout(() => {
    server.close(async () => { await pool.end(); process.exit(0); });
    setTimeout(() => process.exit(1), 20_000).unref();
  }, 5_000);                                       // time for the load balancer to notice
});
```

Node must receive the signal: in a container use `CMD ["node", "server.js"]`, not `npm start` through a shell. As process 1, add `--init` or handle the signals as above.

## Database pools

- One pool per process, not per request. Total connections = instances × processes × pool size; compare with the server's limit.
- `pool.connect()` needs `release()` in `finally`. One forgotten path empties the pool and everything waits without an error.
- A transaction must use one client from begin to commit. `pool.query('BEGIN')` runs on any connection.
- Prisma, Drizzle, TypeORM: inside a transaction callback use the callback's client, not the global one.

## Structure of errors

One error class with `status`, `type` and a safe `title`; everything else is 500 with a fixed text. Log the error object with its `cause`, not `err.message`.

## Tools

- Event loop delay: `monitorEventLoopDelay` from `node:perf_hooks`. A p99 above about 100 ms means something blocks (judgement).
- CPU: `node --cpu-prof`. Memory: `--heapsnapshot-signal=SIGUSR2`; compare two snapshots. A snapshot stops the process and needs about as much memory again.
- Context per request without passing it around: `AsyncLocalStorage`.
- ESLint with types: `no-floating-promises`, `no-misused-promises`, `await-thenable`.

[Don't block the event loop](https://nodejs.org/en/learn/asynchronous-work/dont-block-the-event-loop), [process events](https://nodejs.org/docs/latest-v24.x/api/process.html).
