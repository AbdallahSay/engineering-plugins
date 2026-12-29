# Python, Go, Java: traps by stack

## Python

| Written | Problem | Instead |
|---|---|---|
| `requests.get(url)` | no timeout at all | `timeout=(3, 10)`; one `Session` per thread, or `httpx.AsyncClient` for async |
| `time.sleep`, `requests` in `async def` | stops the loop for everyone | async library, or a plain `def` endpoint: FastAPI runs those in a thread pool |
| `asyncio.create_task(x())` | the loop keeps only a weak reference: the task can vanish | keep it in a set and discard on completion, or `TaskGroup` |
| `except Exception: pass` | hides everything | catch the specific error and log with `exc_info=True` |
| `except BaseException`, bare `except` | swallows `CancelledError` | re-raise cancellation |
| `datetime.utcnow()` | no zone; deprecated since 3.12 | `datetime.now(timezone.utc)` |
| `def f(items=[])` | shared between calls | `None` and create inside |
| FastAPI `BackgroundTasks` for mail that matters | lost on restart | a stored job |
| SQLAlchemy `Session` shared between tasks | not safe | one per request; one per task |
| Django `get()` then `save()` | lost update | `F()` expressions or `select_for_update()` inside `atomic()` |
| `atomic()` and a task queued inside | worker runs before the commit | `transaction.on_commit(...)`; a crash can still lose it, so outbox if it matters |

Thread pool for `def` endpoints: 40 threads by default in Starlette, so 40 slow calls make the 41st wait. Workers multiply memory and database connections. [FastAPI on async](https://fastapi.tiangolo.com/async/), [asyncio tasks](https://docs.python.org/3/library/asyncio-task.html).

## Go

| Written | Problem | Instead |
|---|---|---|
| `http.Get`, `&http.Client{}` | no timeout | one client with `Timeout` and `NewRequestWithContext` |
| body not closed or not read | connection not reused | `defer resp.Body.Close()` after the error check, and read it to the end |
| default transport for one busy host | 2 idle connections per host | raise `MaxIdleConnsPerHost` |
| `http.ListenAndServe` | no server timeouts | `http.Server` with `ReadHeaderTimeout`, `IdleTimeout`; `WriteTimeout` except for streams |
| `sql.Open` and defaults | unlimited open connections, 2 idle | `SetMaxOpenConns`, `SetMaxIdleConns`, `SetConnMaxLifetime` |
| `go f()` in a handler | a panic there ends the process; the request context is cancelled | `recover`, `context.WithoutCancel` plus a timeout, or a queue |
| `rows` loop | errors after the last row are lost | `rows.Err()`, `defer rows.Close()` |
| `return err` everywhere | nobody knows where | `fmt.Errorf("load order %s: %w", id, err)`, compare with `errors.Is` |
| goroutine sends on a channel nobody reads | leak | buffer of one, or `select` with `ctx.Done()` |
| shared map | fatal on concurrent write | mutex; run tests with `-race` |

Since Go 1.25, `GOMAXPROCS` respects the container's CPU limit; earlier versions need it set. [Connections](https://go.dev/doc/database/manage-connections), [net/http](https://pkg.go.dev/net/http).

## Java and Spring

| Written | Problem | Instead |
|---|---|---|
| `@Transactional` on a private or self-called method | the proxy is bypassed: no transaction | public method called from another bean |
| `@Transactional` and a checked exception | commits | `rollbackFor`, or unchecked exceptions |
| HTTP call inside `@Transactional` | holds a connection | split; outbox |
| `spring.jpa.open-in-view` left at its default `true` | connection held during rendering, lazy queries in the view | set `false`, load what you need |
| `RestTemplate` or `RestClient` without a request factory setting | often no timeout | connect and read timeout for each client |
| `@Async`, `@Scheduled` with defaults | one scheduler thread; runs on every instance | set the pool; a lock such as ShedLock, or claim rows |
| `@Async` method that returns `void` | exception only logged | `CompletableFuture`, or a stored job |
| `equals`/`hashCode` from all entity fields | sets break after saving | a stable business key |
| virtual threads and an old pool size | database pool becomes the queue | a semaphore, and watch pool waiting time |

Since JDK 24, `synchronized` no longer pins virtual threads ([JEP 491](https://openjdk.org/jeps/491)); on 21 to 23 it does. [Spring SQL](https://docs.spring.io/spring-boot/reference/data/sql.html).

## In every stack

Look for the same six things: a limit on waiting, a limit on concurrency, a limit on size, who handles the error, what happens on the second execution, what happens at shutdown.
