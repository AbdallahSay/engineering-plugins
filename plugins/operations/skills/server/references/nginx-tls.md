# Nginx and TLS

Checked against Nginx 1.30 (stable) and 1.31 documentation, December 2026. Distributions ship older ones: `nginx -v`.

## A site
```nginx
upstream shop_api {
    server 127.0.0.1:5001;
    keepalive 16;
}
server {
    listen 80;
    server_name shop.example.com;
    return 301 https://$host$request_uri;
}
server {
    listen 443 ssl;
    http2 on;
    server_name shop.example.com;
    ssl_certificate     /etc/letsencrypt/live/shop.example.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/shop.example.com/privkey.pem;
    client_max_body_size 10m;

    location / {
        include snippets/proxy-headers.conf;
        proxy_pass http://shop_api;
        proxy_connect_timeout 5s;
        proxy_read_timeout 60s;
    }
}
```
`snippets/proxy-headers.conf`:
```nginx
proxy_http_version 1.1;
proxy_set_header Connection "";
proxy_set_header Host $host;
proxy_set_header X-Forwarded-For $remote_addr;
proxy_set_header X-Forwarded-Proto $scheme;
```
- `http2 on;` needs 1.25.1; on older versions write `listen 443 ssl http2`.
- The first two lines are needed for `keepalive` before 1.29.7; since then HTTP/1.1 and upstream keepalive are the default ([changes](https://nginx.org/en/CHANGES)). They do no harm. WebSocket paths need `Upgrade` and `Connection "upgrade"` instead, in their own location.
- `$remote_addr` is right when Nginx is the first proxy. Behind a CDN set the real address with `set_real_ip_from` for exactly the CDN's published ranges.
- Add a default server that answers unknown names with `return 444;`, or the first site in the alphabet answers for every name.

## Inheritance, the quiet trap
`proxy_set_header` and `add_header` come from the outer level only if the inner level has *none* of them. One extra header in a location removes all others. Hence the include file. For response headers, 1.29.3 brought `add_header_inherit merge`. Headers on error pages need `always`.

## The slash
`proxy_pass http://api;` passes the path unchanged. `proxy_pass http://api/;` in `location /v1/` removes `/v1/`. Test one real address after each change.

## The application's side
ASP.NET Core trusts forwarded headers only from loopback, one hop, by default ([forwarded headers](https://learn.microsoft.com/en-us/aspnet/core/host-and-deploy/proxy-load-balancer)). In a container the proxy is not loopback: name its network; never clear the lists of trusted proxies to "make it work". `UseForwardedHeaders` belongs before redirects, authentication and rate limits.

## Changing it
```bash
nginx -t && systemctl reload nginx
```
A reload with a faulty file keeps the old configuration and the site goes on working, so the fault shows at the next restart, perhaps weeks later. `nginx -T` prints what the files say now; the browser shows what is running. A *restart* with a faulty file takes down every site.

## 502, 504, 413, 499
| Answer | Meaning | Look at |
|---|---|---|
| 502 | nobody answers, or the connection closed early | does the service listen there; idle time in Node; `error.log` |
| 504 | connected, no answer in time | slow query, blocked threads. A longer limit only hides it |
| 413 | body above `client_max_body_size` (1 MB by default) | both limits: Nginx and the application |
| 499 | the visitor gave up | slow pages; an outside timeout shorter than yours |

## Certificates
- Short lifetimes are coming: Let's Encrypt's default profile goes to 64 days on 10 February 2027 and 45 days on 16 February 2028 ([plan](https://letsencrypt.org/2025/12/02/from-90-to-45)). Fixed intervals in scripts will break. Run the client at least daily and let it decide.
- The reload belongs to the renewal: an executable file in `/etc/letsencrypt/renewal-hooks/deploy/` that runs only after success:
```bash
#!/bin/sh
set -e
nginx -t
systemctl reload nginx
```
- Test: `certbot renew --dry-run`. Whether hooks run in a dry run depends on version and options, so also run the hook once by hand.
- `fullchain.pem`, not `cert.pem`: with the missing intermediate, browsers often work and API clients fail.
- Test against the staging service. Production allows five certificates for the same set of names in seven days ([limits](https://letsencrypt.org/docs/rate-limits/)); deleting and asking again uses them up.
- HTTP-01 needs port 80 from everywhere. Wildcards need DNS-01, whose key can change your DNS: limit it to that record.
- Expiry mails from Let's Encrypt ended in 2025. The check from outside is now your only warning.

## What you may leave alone
Cipher lists copied from old articles age badly. The defaults for protocols are TLS 1.2 and 1.3. If a requirement exists, generate a list for the installed version with [Mozilla's generator](https://ssl-config.mozilla.org/). HSTS cannot be taken back quickly: start with a short `max-age`.
