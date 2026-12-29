# Configuration, delivery and response

## Secrets

- Development: user secrets or an ignored file. Production: a secret manager, or a file only the service account can read.
- One credential per service and environment, with the least rights. The application's database login cannot change the schema.
- Scan the repository and its history in CI. After a leak: the `leaked-secret` skill.
- Anything sent to the browser is public, whatever the variable is called.

## Behind a proxy

- The proxy **overwrites** `X-Forwarded-*`; the application trusts them only from the proxy's address, for the expected number of hops. Otherwise anyone can choose their own address and defeat rate limits.
- Reject unknown hosts. Build absolute links from configuration.
- Internal ports listen on loopback or a private network. Container port publishing can bypass the host firewall, so test from outside.
- Health details, metrics, dashboards and API explorers aren't public.

## Server

The `operations` plugin has the details. In short: only 80 and 443 public; SSH by key and restricted; automatic security updates; one unprivileged account per service; database not reachable from the internet; backups encrypted, off the server, and **not deletable with the server's own credentials**.

## Dependencies and CI

- Lock files committed and enforced. Review new packages for owner, age, install scripts and look-alike names. Wait a few days before taking a brand-new release, except for security fixes (`min-release-age` in npm).
- A name from memory or a chatbot may not exist, or may be registered by an attacker. Start from the project's own documentation.
- Dependency install scripts: npm 12 blocks them by default, older versions do not. Approve them one by one.
- Audit on every build; fix what is reachable first.
- Workflow permissions read-only by default; third-party actions pinned to a commit; no secrets to code from forks (`pull_request_target` needs care). Prefer short-lived cloud identity over stored keys.
- Production deploys need approval and leave a record.

## Logs and alerts

Record sign-ins, denials, role and setting changes, exports and admin actions, with who, what, when, tenant and correlation ID. Never passwords, tokens, cookies, full card numbers or request bodies. Alert on: many failures for one account or address, a burst of cross-tenant denials, a new admin, a large export, a failed backup.

## When something happens

Contain (end sessions, rotate, disable) → keep evidence → find the scope → fix → tell those affected as the law and contracts require → write what will prevent it. Decide **now** who can switch things off, and rehearse once. Legal notice periods vary by country; ask a professional.
