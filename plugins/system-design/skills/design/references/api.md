# API design

## Style

| Style | Good for | Watch |
| --- | --- | --- |
| REST over JSON | Public and general APIs | Chatty screens, vague errors |
| gRPC | Internal calls, streaming, strict contracts | Browsers need a proxy |
| GraphQL | Many clients with different shapes | Query cost limits, per-field authorisation, N+1 |
| Events or webhooks | Telling others something happened | Signing, retries, ordering, replay |

## Contract checklist

- Resources are nouns; state changes that are more than an edit get their own operation (`POST /orders/{id}/cancel`).
- Every list is paginated, with a maximum page size. Prefer cursors.
- Errors use one format everywhere (RFC 9457 problem details) with a stable machine-readable code, and field-level details for validation.
- 400 malformed, 401 not authenticated, 403 not allowed, 404 absent or hidden, 409 conflict, 422 rule violated, 429 slow down, 503 try later.
- Unsafe operations that clients may retry accept an `Idempotency-Key`.
- Concurrent edits use a version or `ETag` with `If-Match`; reject stale writes.
- Long work returns 202 and a status resource.
- Authorisation is checked per object, on the server, in the service that owns the data. Broken object-level authorisation is first in the OWASP API Top 10.
- Return explicit response models, never database entities. Bind explicit request models, or a client will set `isAdmin`.
- Limits on body size, page size, nesting and rate.
- Timestamps in ISO 8601 with offset; money as minor units plus currency; big integers as strings for JavaScript clients.

## Change

- Adding optional fields is safe if clients ignore unknown ones. Removing, renaming, retyping or tightening is breaking.
- Adding an enum value breaks strict clients. Document that new values may appear.
- Version only when you must; publish a removal date; measure who still calls the old one.
- Keep an OpenAPI or proto file as the source, and fail CI on a breaking diff.
