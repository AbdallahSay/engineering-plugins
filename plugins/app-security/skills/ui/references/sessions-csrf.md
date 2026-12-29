# Sessions, CSRF, CORS and redirects in the browser

## Where to keep a session

| Place | Script can read it | Verdict |
| --- | --- | --- |
| `HttpOnly` cookie | No | Default |
| Memory | While the page is open | Acceptable for short access tokens |
| `localStorage`, `sessionStorage` | Yes | Not for tokens: one injected script takes them away |

An injected script can still act as the user while the page is open, so a cookie limits the damage; it doesn't cure XSS.

## CSRF

Applies whenever the browser attaches proof by itself, which means cookies.

- `SameSite=Lax` or `Strict` as the first layer. Subdomains count as the same site, so an abandoned subdomain is a risk.
- A token checked by the server on every unsafe method, renewed after sign-in. Or require a custom header and check `Origin`.
- Angular's `HttpClient` copies the `XSRF-TOKEN` cookie to `X-XSRF-TOKEN` for relative, same-origin, state-changing requests. The server must set and check it.
- Protect the login form as well: signing a victim into the attacker's account is an attack.
- `GET` changes nothing, including sign-out and "approve" links in emails.

## CORS

It relaxes the browser's rules; it isn't a firewall. Same-origin apps need none. Never reflect any `Origin` together with credentials. Compare whole origins, not endings.

## Redirects

```ts
export function safeReturn(value: string | null, origin: string, fallback = '/'): string {
  if (!value) return fallback;
  try {
    const url = new URL(value, origin);
    const path = url.pathname + url.search;
    // "/.//evil.example" has our origin, but its path is "//evil.example", which leaves the site.
    return url.origin === origin && !path.startsWith('//') ? path : fallback;
  } catch { return fallback; }
}
```

Checking that it starts with `/` isn't enough: `//evil.example` and `/\evil.example` leave the site. Checking only the parsed origin isn't enough either. Apply the same check on the server.

## Leaving and coming back

Clear user state on sign-out in every tab. After sign-out, Back must not show private data (`Cache-Control: no-store`). When the session ends mid-form, keep the text, ask the user to sign in and don't pretend it was saved. A second user on the same device must see nothing of the first.
