# Where good sources disagree

Each line gives both sides and the condition that decides.

| Question | One side | The other | What decides |
| --- | --- | --- | --- |
| Rewrite Git history after a leak? | Many guides: remove it first | [GitHub](https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/removing-sensitive-data-from-a-repository): revoke first, then a rewrite is usually unnecessary | Can the content be replaced? A key can. Personal data cannot, so there a rewrite makes sense |
| Can filters stop prompt injection? | Vendors sell detectors | [NCSC](https://www.ncsc.gov.uk/blog-post/prompt-injection-is-not-sql-injection) and [Willison](https://simonwillison.net/2025/Jun/16/the-lethal-trifecta/): no reliable line exists | Damage if it passes once. Low: a filter helps against noise. High: change the design |
| Two of the three powers: safe? | [Meta](https://ai.meta.com/blog/practical-ai-agent-security/): a workable rule for today | The same article: not sufficient alone | Even with two, an agent can be made to change the wrong thing. Keep narrow tools |
| Token in `localStorage`? | Immune to CSRF, simple | Any script can take it | The cookie wins when the application has its own backend. Without one, short-lived tokens in memory |
| Anti-forgery token for a JSON API? | The browser's preflight already stops other sites | Preflight depends on the CORS setting, and nothing in the framework tells you when it changes | Cookie sign-in: check anyway, it costs one filter. Header sign-in: not needed |
| Update at once, or wait? | Known holes are attacked quickly | New releases are sometimes hostile, and are mostly found within days | Is the hole reachable in your system? Then now, after reading the change. Otherwise wait a few days |
| Is row-level security enough? | Holds even when the application forgets | Owners and special roles skip it, and connections are reused | Use it as a second layer, tested with the application's own role |
| 404 or 403 for someone else's record? | 403 is honest and easier to debug | 404 reveals nothing | 404 for objects of other customers, 403 for an action the role lacks |
| Force regular password changes? | Old company policies and some auditors | [NIST](https://pages.nist.gov/800-63-4/sp800-63b.html): only after a sign of compromise | A contract may still demand it. Then say so, and add a second factor |
| Strict policy or host list in CSP? | A host list is easier to start with | [Research from 2016](https://research.google/pubs/csp-is-dead-long-live-csp-on-the-insecurity-of-whitelists-and-the-future-of-content-security-policy/): host lists were mostly bypassable | Nonces when each response is rendered; hashes when pages are cached |

The decisions in the last column are judgement, built on the linked sources.
