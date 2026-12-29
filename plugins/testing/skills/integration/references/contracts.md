# Contracts between programs

A mock of the other side shows what you believed on the day you wrote it. A contract check keeps that belief honest.

## Choose

| Situation | Use |
| --- | --- |
| One team, one repository, server and web app together | Generated client or shared types from OpenAPI, plus a breaking-change check in CI |
| Public API, consumers unknown | OpenAPI specification, breaking-change check, versioning rule. Consumer-driven contracts don't fit: [Pact's own page](https://docs.pact.io/faq/convinceme) says so for unknown consumers |
| Several teams, known consumers | Pact or similar: each consumer publishes what it uses; the provider verifies before release |
| Someone else's service | Stub from its specification or sandbox, plus a small scheduled test against the sandbox |
| Messages and events | Schema with compatibility rules, plus old sample messages that today's reader must accept |

Pact costs a broker, a workflow and discipline in both teams. For two parts that are released together it is overhead.

## OpenAPI as a gate

1. Generate the document at build time and commit it. A reviewer then sees contract changes as a normal diff.
2. In CI generate it again and fail if it differs from the committed file.
3. Compare with the released version: `oasdiff breaking old.yaml new.yaml --fail-on ERR` ([oasdiff](https://github.com/oasdiff/oasdiff)). Check the flags of the installed version.
4. Prove that the document is true: validate real answers from API tests against the schema. A generated document can miss error answers, nullable fields and headers.

A tool sees structure only. These pass a structural check and still break clients:

- An enum value that old clients don't know.
- The same field with another unit, zone or rounding.
- Ordering that clients relied on; a smaller page size; `null` that used to be an empty list.
- 404 changed to 403; an error code renamed.
- A number beyond 2^53 sent as JSON number to a browser.

Keep a few recorded requests of the **previous** client release and run them against the new server. During a rolling release both versions are live.

## Consumer side

```typescript
// The stub is typed by the generated client, so a changed contract breaks the build, not the customer.
const item: components['schemas']['ItemDto'] = { id: 7, name: 'Tea', price: 10, available: false };
http.expectOne('/api/items/7').flush(item);
```

Test how the screen treats an unknown enum value, a missing optional field, an extra field and an empty list. These are the changes that arrive without notice.

## Outside services

- Keep real sample answers in the repository, with source and date, without secrets.
- Fake at the network edge so that signing, serialisation, time-outs and retries run.
- Test the bad days: timeout after the other side did the work, duplicate webhook, webhooks in the wrong order, 429 with `Retry-After`, HTML instead of JSON.
- A **scheduled** run against the sandbox tells you when the provider changed. Keep it out of the merge gate: their outage must not stop your release.
- Payment providers: `payments:integrate` when installed.

## Messages

- A handler must survive the same message twice, a message for a deleted object, and messages in the wrong order.
- Test publishing inside the transaction: roll back, and check that nothing was sent (outbox).
- Keep one sample of every version ever published. Reading them is a unit test that costs nothing.
