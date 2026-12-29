# Headers and Content-Security-Policy

## Baseline

| Header | Start with |
| --- | --- |
| `Content-Security-Policy` | Below |
| `Strict-Transport-Security` | `max-age=300`, raise to a year when stable. `includeSubDomains` affects every subdomain; `preload` is hard to undo |
| `X-Content-Type-Options` | `nosniff` |
| `Referrer-Policy` | `strict-origin-when-cross-origin`, or `no-referrer` for private pages |
| `Permissions-Policy` | Turn off camera, microphone and location unless used |
| `X-Frame-Options` | `DENY`, for old browsers beside `frame-ancestors` |
| `Cross-Origin-Opener-Policy` | `same-origin`, unless sign-in pop-ups need otherwise |
| `Cache-Control` | `no-store` on signed-in pages and responses |

## A useful policy

```
default-src 'self';
script-src 'nonce-{random per response}' 'strict-dynamic';
style-src 'self' 'nonce-{same}';
img-src 'self' https://img.example.com;
connect-src 'self';
object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none';
report-to csp; report-uri /csp-reports
```

Reports also need the header `Reporting-Endpoints: csp="https://app.example.com/csp-reports"`. That endpoint is public: limit its rate and size, and treat its content as hostile.

- `'unsafe-inline'` or a list of large CDNs in `script-src` gives almost no protection against injected scripts.
- A nonce is random **per response**. A page cached with its nonce gives every visitor the same one. For cached or prerendered pages use hashes.
- Angular: the nonce goes on `ngCspNonce`; with server rendering use that attribute and not the `CSP_NONCE` token, which misses scripts added at build time. `security.autoCsp` hashes scripts at build time and, according to Angular's guide, can't be used with server-side rendering. Server rendering adds inline scripts, so test the real response.
- `strict-dynamic` lets trusted scripts load others and ignores host lists.
- Trusted Types (`require-trusted-types-for 'script'`) blocks unsafe DOM writes in browsers that support it. Try it in report-only mode first.

## Rolling it out

`Content-Security-Policy-Report-Only` with a working report endpoint → visit every screen → fix our own inline code instead of loosening the policy → enforce on admin first → keep reports, because a sudden new one may be an attack. Set headers in one place so error pages get them too.
