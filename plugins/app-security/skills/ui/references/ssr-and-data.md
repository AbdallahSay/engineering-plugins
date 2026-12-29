# Server rendering and data exposure

## Server rendering

- **State between requests.** A module-level variable or singleton on the server is shared by every visitor. One user's data can reach another. Keep request data in the request's scope, and test two users at the same time.
- **Transferred state is public.** Anything put in `TransferState`, `__NEXT_DATA__` or props of a client component is readable in the page source. Choose fields; don't pass the entity.
- **Caching.** Never cache a page made for a signed-in user in a shared cache. The key includes host, tenant, language and version.
- **Host.** Don't build addresses from the `Host` header. Angular's server rendering refuses hosts outside its allowed list; add the exact domain, never `*`.
- **Outgoing calls.** A server fetch with a path from the visitor can be steered elsewhere (SSRF). Fix the origin in configuration and encode the rest. Forward cookies only on purpose.
- **Server functions are public endpoints.** Next.js actions and route handlers need their own permission checks. A check only in middleware has been bypassed before.
- **Rendering costs processor time.** Limit it per client, including unknown paths.
- Keep the framework patched; server rendering has had remote-execution bugs.

## What the browser reveals

- **Bundles**: everything under `NEXT_PUBLIC_`, `VITE_`, `REACT_APP_` or `environment.ts` is public. A key there must be harmless or restricted by origin and quota.
- **Source maps** publish your code. Upload them to the error tracker, not to visitors.
- **Responses**: the browser shows the whole JSON, not just the columns on screen. Hide fields on the server.
- **Addresses** end up in history, logs, analytics and referrers. No tokens or personal data in them.
- **Titles, notifications and link previews** show on shared screens.
- **Analytics and session recording** copy what they see. Mask inputs, and keep them out of private pages.
- **Errors** give a reference number, not a stack trace or a query.

## Frames and messages

- Receiving `message`: check `event.origin` against an exact list, then check the shape of the data.
- Sending: name the target origin, never `'*'`, when the content matters.
- Embedding: `sandbox` with only what is needed. `allow-scripts` with `allow-same-origin` on your own origin cancels the sandbox.
- Opening another site: modern browsers cut the link back by default for `target="_blank"`; add `rel="noopener"` for older ones.
