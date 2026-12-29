# Security and operations

## Threat model in twenty minutes

Draw trust boundaries on the diagram. For each crossing ask STRIDE:

| Threat | Question | Usual answer |
| --- | --- | --- |
| Spoofing | Can someone pretend to be another? | Strong authentication, signed webhooks, mTLS or workload identity |
| Tampering | Can data be changed on the way or at rest? | TLS, signatures, constraints |
| Repudiation | Can someone deny doing it? | Append-only audit log with actor and time |
| Information disclosure | Can the wrong person read it? | Per-object authorisation, encryption, log redaction |
| Denial of service | Can one caller exhaust us? | Limits, quotas, timeouts |
| Elevation | Can a user become an admin? | Deny by default, server-side checks |

Always check: cross-tenant access, server-side request forgery wherever a URL is accepted, file uploads, secrets in code or logs, admin endpoints on the public network, and third-party scripts on sensitive pages.

- Least privilege for people, services and database users. Separate credentials for the app and for migrations.
- Secrets live in a secret manager, are rotated, and never reach the client bundle.
- Collect less personal data: what you don't store can't leak. Set a retention period for each kind.

## Observability

- **SLO first**, then alert on error-budget burn rate, on symptoms users feel. CPU is for diagnosis, not for waking people.
- Metrics: rate, errors, duration per endpoint; utilisation, saturation, errors per resource.
- Structured logs with trace ID, tenant and user ID. No secrets, card data or tokens.
- Traces across every call and message, using OpenTelemetry.
- **Business metrics** catch what technical ones miss: orders per minute falling to zero with every server healthy.
- Each alert links to a runbook and needs a human action. Otherwise delete it.

## Delivery

- Small, frequent, automated, reversible. Separate deploy from release with feature flags, and remove the flags.
- Canary or rolling with automatic rollback on SLO breach.
- Database changes follow expand and contract, so that rolling back the app is always safe.
- Infrastructure as code. Staging differs from production only in size and data.

## Readiness questions

1. How do we know it is broken, within how many minutes?
2. Who is called, and what do they do first?
3. How do we roll back, and when was that last tried?
4. When did we last restore a backup, and how long did it take?
5. What happens at three times peak?
6. What does it cost per month now, and at ten times the load? What is the biggest line?
