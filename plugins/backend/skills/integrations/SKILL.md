---
name: integrations
description: Load this before writing code that calls another system over the network or receives its webhooks - HTTP clients, timeouts, retries, circuit breakers, provider errors, callbacks. Triggers - "call this API", "integrate with", "HttpClient", "retry", "webhook", "اربط مع", "الـ API الخارجي بيقع", "timeout". For payment gateways use the payments plugin.
argument-hint: "[provider or call]"
---
# Calling other systems

Answer in the user's language; code and identifiers in English. Lead with the answer and keep it short: this page is a checklist for you, not an outline for the reply.

## First

1. Read the provider's current documentation: limits, timeouts, errors, idempotency, sandbox, webhook signature. If you cannot open it, say that field names and behaviour are unverified. Never fill gaps from memory: invented endpoints look exactly like real ones.
2. Find the project's existing client and its resilience settings, and read the package versions.
3. Ask what the user of our application should see when this system is down for an hour. The answer decides between a synchronous call and a job.

| Our need | Shape |
|---|---|
| reply shown on the screen now | direct call with a tight total limit and a designed "not available" |
| must happen, not necessarily now | outbox and worker: `jobs` |
| data read often, changes rarely | cached copy with a known age: `caching` |
| they tell us about changes | webhook, plus a regular comparison for the ones that got lost |

## Rules

- One typed client per provider. The rest of the code sees our words, not theirs.
- **Two limits:** per attempt and for everything together. The total is smaller than our caller's limit.
- Retry only what is safe to repeat, only for temporary failures, in one layer, with jitter.
- After a timeout on a write, the result is **unknown**. Query it or repeat with the same idempotency key; never treat it as failed.
- The result type separates "refused" from "unavailable".
- Check their data like user input: status, content type, size, required fields.
- Base address and keys come from configuration, checked at start. Addresses that users supply: `app-security` (SSRF).
- No call inside a database transaction.

## Most likely mistakes here

BE-10 empty value instead of an error · BE-22 call inside a transaction · BE-33 no timeout · BE-34 `POST` retried · BE-35 webhook once and in order · BE-01 invented endpoint or field. Details: skill `ai-pitfalls`.

## References

- `references/http-clients.md`: client per provider in .NET, address traps, reading replies
- `references/resilience.md`: numbers for timeouts, retries, breaker, limits; what is not worth it
- `references/webhooks.md`: receiving and sending

## Prove it

1. Stub the transport, keep the real policy, and test: 500, 429 with `Retry-After`, no answer, 200 with an HTML page, valid JSON with a missing field. Samples: `../ai-pitfalls/references/control-tests.md`.
2. Count the calls the stub received for a failing `POST`: one, unless a key protects it.
3. Measure the time until our own reply when the provider hangs. It must be below the stated limit.
4. One real call against the sandbox, if the user has set up access. Never against production, never with a key pasted into the chat.
5. `node "${CLAUDE_PLUGIN_ROOT}/scripts/scan-backend.mjs" --only BE-10,BE-22,BE-33 <changed paths>`.

A test against your own stub proves your handling, not that the provider behaves that way. Say which of the two you have.
