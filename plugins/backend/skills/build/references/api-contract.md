# API contract and its evolution

Clients depend on everything they can observe, including what you never promised: order, error texts, timing ([Hyrum's law](https://www.hyrumslaw.com/)).

## What breaks

| Change | Request | Response |
|---|---|---|
| add an optional field | safe | safe if clients ignore unknown fields; say so in the docs |
| add a required field | **breaks** | safe |
| remove or rename a field | the value is silently ignored | **breaks** |
| optional becomes required | **breaks** | safe |
| required becomes optional or nullable | safe | **breaks** |
| new enum value | safe | often breaks: generated clients and `switch` |
| tighter limit | **breaks** | safe |
| wider limit | safe | can overflow the client's column or field |
| other default, order, page size | breaks quietly | breaks quietly |
| other status code or error type | - | **breaks** |

`node "${CLAUDE_PLUGIN_ROOT}/scripts/openapi-diff.mjs" released.json new.json` finds the structural ones. Meaning, order and timing it cannot see.

## Change without breaking

1. **Expand:** add the new field; fill old and new.
2. **Move:** announce, then measure who still uses the old one: log the client and field. If you cannot measure it, you cannot remove it.
3. **Contract:** remove when use is zero or the announced date has passed. Send `Deprecation: @<unix time>` ([RFC 9745](https://www.rfc-editor.org/rfc/rfc9745.html)) and `Sunset: <HTTP date>` ([RFC 8594](https://www.rfc-editor.org/rfc/rfc8594.html)) meanwhile.

Even with one frontend in the same repository, old and new versions run together during a deployment, and an open browser tab keeps the old script for hours. The new server must accept what the old client sends.

A new version (`/v2`) is for changes that cannot be expanded. It doubles code, tests and support until v1 is gone. Do not create `/v1` ceremony around an API with one client you deploy yourself; do keep the rules above.

## Lists

- Server-side maximum (for example 100), default smaller. Clamp or refuse a larger request, and document which.
- **Page numbers** cost more the deeper you go and skip or repeat rows when data changes. Fine for small admin tables.
- **Keyset** (`WHERE (CreatedAt, Id) < (@c, @id) ORDER BY CreatedAt DESC, Id DESC`) stays fast and stable. The order must end in a unique column. SQL Server has no row comparison; write `CreatedAt < @c OR (CreatedAt = @c AND Id < @id)`.
- Give clients an opaque cursor (`nextCursor`), not its parts. It is not a permission: apply the tenant filter again on every page.
- A total count is a second query, often the slow one. Return it only if a screen shows it.
- Allow sorting and filtering only by listed fields that have an index.

## Writes

| Case | Shape |
|---|---|
| create | `POST` → 201 + `Location`; idempotency key if a retry would hurt |
| replace | `PUT` with version |
| partial change | `PATCH` with [JSON Merge Patch](https://www.rfc-editor.org/rfc/rfc7396.html): absent means "leave", null means "clear". A C# type with nullable properties cannot tell the two apart; use `JsonElement`, a wrapper type, or separate commands |
| state change | a command: `POST /orders/{id}/cancel`, not `PATCH status` |
| delete | 204; the second call 204 or 404, choose one |
| bulk | limit the count; say whether it is all-or-nothing or one result per item |
| slow | 202 + status URL |

## Details worth fixing on day one

- IDs as strings; opaque in the documentation.
- Instants as ISO 8601 with offset. A date without time is `2026-12-28`, not midnight somewhere.
- Money: amount with currency; minor units or a decimal string.
- Names stay in one language and style; user-facing text carries its language.
- Omit or null for "no value": choose one and document it.
- Collections inside an object, never a bare array at the top: you will want to add `nextCursor`.

## OpenAPI

.NET 10 writes OpenAPI 3.1 and .NET 11 writes 3.2 by default. Pin the version (`options.OpenApiVersion`) before comparing or generating clients. Generate the document in the build with `Microsoft.Extensions.ApiDescription.Server`, store the released one in the repository, and compare in CI. An unexplained difference in the generated client is a finding.

Good rule books to compare with: [Google AIP-180](https://google.aip.dev/180), [Zalando guidelines](https://opensource.zalando.com/restful-api-guidelines/).
