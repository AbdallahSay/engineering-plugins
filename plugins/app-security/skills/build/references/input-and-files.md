# Input, files and outgoing requests

## Injection

- **SQL**: parameters always. Names of columns and sort order can't be parameters, so map them from a fixed list.
- **Processes**: pass an argument list, never a shell string. Better, use a library.
- **HTML from users**: store as given, sanitise with a maintained library at output, allow a short list of tags. Email and PDF templates are HTML too.
- **Spreadsheets**: a cell starting with `=`, `+`, `-` or `@` can run as a formula when exported to CSV.
- **Logs**: structured fields, not joined strings.
- **AI prompts**: see the `llm-features` skill.

## Uploads

1. Limit size at the proxy and in the application, and limit concurrency.
2. Allow a short list of types; check the content, not the name or the declared type.
3. Re-encode images. That removes hidden content and location data. Limit pixels as well as bytes.
4. Choose the stored name yourself. Never use the uploaded name in a path.
5. Store outside the web root, preferably in object storage, and serve from **another domain** with the correct type, `X-Content-Type-Options: nosniff`, and `Content-Disposition: attachment` unless it must be displayed.
6. SVG and HTML are programs. Refuse them, or never serve them from the application's domain.
7. Archives: limit entries and expanded size, and reject paths that leave the folder.
8. Private files need a check on every request, or a short-lived signed address.

## Fetching an address the user gave (SSRF)

Avoid it if you can. Otherwise allow a fixed list of hosts. If any host must work: `https` only; resolve the name, allow only globally routable addresses (this refuses private, loopback, link-local, `0.0.0.0`, `100.64.0.0/10` and multicast; unwrap `::ffff:` first), connect to the address you checked, recheck every redirect, limit time and size, and run it where the network cannot reach internal systems.

## Webhooks received

Verify the signature over the raw body, in constant time, before parsing. Reject old timestamps, expect repeats.

## Parsing

No native object deserialisation of untrusted data, no polymorphic types chosen by the input, no external entities in XML. Limit depth and size.
