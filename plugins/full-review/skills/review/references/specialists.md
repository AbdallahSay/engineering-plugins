# Choosing who checks what

Look at the skills available in this session first. Names change; choose by purpose from the description, not from memory. If a skill is not in the list, it is not installed: use the short check here. Do not run two skills with the same job.

| The change touches | Look for a skill about | If none |
| --- | --- | --- |
| Browser code | frontend engineering or review | F below |
| Server code, jobs, outgoing calls | backend review | B |
| Schema, queries, migrations | database design, tuning or migration | D |
| Module boundaries, new layers or projects | architecture inside a codebase | A |
| New service, queue, cache, scaling | system design review | A, and ask for the numbers behind it |
| Sign-in, roles, tenants, uploads, HTML from users, secrets | application security | S |
| Charges, refunds, balances | payments review | M |
| Public pages, URLs, metadata | SEO audit | P |
| Tests, flakiness, CI | testing | T |
| What it looks like | interface design or accessibility | F, plus keyboard and contrast |

Hand each one the paths and the intent, not your conclusion. Ask for findings in one format so they can be merged. Remove duplicates by cause: one missing check seen by three reviewers is one finding.

**Cost.** Loading a skill costs its text. An agent rereads the code from zero, so three agents cost roughly three reviews. Use an agent when a fresh view is the point, or when the reading is large and separate.

## Short checks

**F, browser.** Loading, empty, error and slow states exist. A second click does nothing harmful. Subscriptions, timers and listeners end with the component. Late answers do not overwrite newer ones. Server and browser render the same first view. Works by keyboard; labels exist; right-to-left holds.

**B, server.** Input validated on the server. Each outgoing call has a timeout and a decision about failure. Nothing slow happens inside a transaction. A repeated request has one effect. Cancellation is passed on. Errors are logged once with context and shown without internals.

**D, database.** Rules that must hold are constraints. New queries have an index that fits, and a limit. Migration safe with the old version running and with the real row count. Two writers at once: who loses?

**A, structure.** Follows the pattern already there, or says why not. Dependencies point one way. No layer added for one caller. Could it be deleted later?

**S, security.** For each entrance: who may call it, and whose record is it? Tenant from the session. User text shown as text. No secret in code, logs or the bundle. Then say plainly that this was not a security review.

**M, money.** Decimal or integer minor units, never float. Retry, double click and repeated webhook charge once. State only moves forward. Then recommend a proper payment review.

**P, public pages.** Right status code, title, canonical and main text in the HTML **source**. Old addresses redirect.

**T, tests.** The new test fails without the change. It asserts the result, not that a mock was called. Patterns to look for: `weak-tests.md` in the `verify-done` skill.
