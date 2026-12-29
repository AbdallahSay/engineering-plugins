# Hidden errors and the happy path

Why this group comes first in a review: in a study of 198 failures of large data systems, 92% of the catastrophic ones came from wrong handling of errors that the software had already noticed, and 35% from trivial mistakes: an empty handler or one that only logs, a catch that is too broad, a `TODO` in the handler. 77% could be reproduced by a unit test ([Yuan et al., OSDI 2014](https://www.usenix.org/system/files/conference/osdi14/osdi14-paper-yuan.pdf)). So: **read and test every catch block.**

### BE-10 Failure turned into a normal value
**Writes** `catch { return []; }`, `return null`, a default price, "fall back to cache". **Looks right** because it seems robust and the screen stays pretty. **Breaks**: an outage looks like "no orders", people act on it, and nobody is alerted. If the empty list is cached, the outage outlives its cause.
**Detect** `CATCH_FALLBACK`. Ask: can the caller tell "none" from "unknown"?
**Instead** return a type with both outcomes, or let the exception go to the central handler. A fallback is a product decision: name it, log it, count it.
**Control (3)** test the failing dependency: expect the failure, not the empty value. Judgement.

### BE-11 Error swallowed or stripped
**Writes** an empty catch, `throw ex;`, `LogError(ex.Message)`, `.catch(() => {})`, or a Node handler that logs `uncaughtException` and carries on. **Looks right** because the crash is gone. **Breaks** the investigation: no stack trace, no trace at all, or a process running in an unknown state.
**Detect** `CATCH_EMPTY`, `CATCH_TODO`, `THROW_EX`, `LOG_MESSAGE_ONLY`, `PROMISE_CATCH_EMPTY`, `EXCEPT_PASS`, `CONTINUE_AFTER_CRASH`; analyzer `CA2200` for `throw ex`.
**Instead** catch only what you can handle, at the place that can handle it. Log the exception object once. Node: log, then exit and let the supervisor restart ([documented](https://nodejs.org/docs/latest-v24.x/api/process.html#warning-using-uncaughtexception-correctly)).
**Control (2)** script and analyzer.

### BE-12 Internal text sent to the client
**Writes** `Results.Problem(ex.Message)`. **Looks right** because it helps during development. **Breaks**: table names, paths and other customers' values reach strangers, and clients start to depend on the text.
**Detect** `ERROR_TEXT_TO_CLIENT`.
**Instead** fixed titles per error kind, plus the trace ID so support can find the log.
**Control (3)** "An unexpected error reveals nothing". Measured.

### BE-13 Wrong status code
**Writes** 200 with `{ "success": false }`, 500 for bad input, 404 for a failing dependency. **Looks right** because the browser shows a message. **Breaks** everything that reads codes: retries, caches, alerts, client libraries.
**Detect** list each endpoint's failures and the code each returns.
**Instead** the table in `../build/references/validation-errors.md`, in one central mapper.
**Control (3)** one test per failure code of the endpoint. Judgement.

### BE-14 Binding fills the gaps
**Writes** `record Order(string Name, int Quantity, Status Status)` and trusts it. **Looks right** because the types are non-nullable. **Breaks**: with System.Text.Json defaults, `{}` gives `Name = null`, `Quantity = 0` and the first enum value; `99` is accepted as an enum; misspelled fields vanish. The code then stores a real-looking order.
**Detect** post `{}` to every write endpoint.
**Instead** strict JSON options plus validation; start enums at 1 so 0 means "missing"; make a field nullable when "not sent" has a meaning.
**Control (1)** `RespectNullableAnnotations` and `RespectRequiredConstructorParameters` return 400 by themselves; see `../build/references/validation-errors.md`. Measured.

### BE-15 Only the happy path
**Writes** the case from the request and stops. **Looks right** because the demo works. **Breaks** on the empty list, the second click, the deleted parent, the 10,000-row tenant, Arabic text, a time zone, a provider that is down.
**Detect** for each endpoint write one line for: missing, invalid, duplicate, not allowed, concurrent, dependency down, too many.
**Instead** answer each line in code, or say in the report which one is not handled.
**Control (3)** a test per line that matters. A tool cannot know which cases the business has. Judgement.
