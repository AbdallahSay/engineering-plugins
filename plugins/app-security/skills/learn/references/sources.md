# What was read, and what it changed

Read in December 2026 for version 0.2.0. *Full* means the whole text; *part* the named sections; *abstract* only that; *search* a result page, never opened. Version 0.1.0 kept no such notes, so its sources are in `library.md` without a reading record.

## Studies and reports

| Source | Date | Read | Changed here |
| --- | --- | --- | --- |
| [Do Users Write More Insecure Code with AI Assistants?](https://arxiv.org/abs/2211.03622) | 2022 | abstract | SX-51: confidence is no evidence |
| [Asleep at the Keyboard?](https://arxiv.org/abs/2108.09293) | 2021 | abstract | about 40% of 1,689 programs vulnerable; the reason for a catalogue |
| [BaxBench](https://baxbench.com/) | 2025 | page | working code is not safe code: tests must include attacks |
| [Veracode, AI code security](https://www.veracode.com/blog/fall-2026-genai-code-security/) | Oct 2026 | part; a vendor's own test | XSS and log injection are the weakest: SX-14, SX-29 |
| [Package hallucinations](https://arxiv.org/abs/2406.10279) | 2024 | part | SX-30: invented names repeat, and a registry entry proves nothing |
| [State of Secrets Sprawl 2026](https://blog.gitguardian.com/the-state-of-secrets-sprawl-2026/) | Mar 2026 | blog, not the report; vendor | SX-35; siblings in `leaked-secret` |
| [Design patterns for securing LLM agents](https://arxiv.org/abs/2506.08837) | 2025 | part: patterns, first cases | table of designs in `llm-features` |

## Incidents

| Source | Date | Read | Changed here |
| --- | --- | --- | --- |
| [Generated apps with open tables, CVE-2025-48757](https://mattpalmer.io/posts/2025/05/statement-on-CVE-2025-48757/) | May 2025 | most | SX-06; a policy that exists is not a policy that works |
| [Next.js middleware bypass](https://vercel.com/blog/postmortem-on-next-js-middleware-bypass) | Mar 2025 | full | SX-04: check where the data is |
| [PostHog, worm in npm packages](https://posthog.com/blog/nov-24-shai-hulud-attack-post-mortem) | Nov 2025 | about three quarters | SX-32; a warning had been ignored, so leads need an answer |
| [CISA alert, tj-actions](https://www.cisa.gov/news-events/alerts/2025/03/18/supply-chain-compromise-third-party-tj-actionschanged-files-cve-2025-30066-and-reviewdogaction) | Mar 2025 | full | rule `ACTION_UNPINNED`; build logs in `by-kind.md` |
| [CircleCI, January 2023](https://circleci.com/blog/jan-4-2023-incident-report/) | Jan 2023 | most | check use from the exposure, not the discovery |
| [Cloudflare, Thanksgiving 2023](https://blog.cloudflare.com/thanksgiving-2023-security-incident/) | Feb 2024 | most | rotate "unused" keys; look for a second way in |
| [Hidden text in rules files](https://www.pillar.security/blog/new-vulnerability-in-github-copilot-and-cursor-how-hackers-can-weaponize-code-agents) | Mar 2025 | part; vendor | rule `HIDDEN_TEXT`, SX-34 |
| [Assistant deletes a production database](https://www.theregister.com/2025/07/21/replit_saastr_vibe_coding_incident/) | Jul 2025 | press article, most | SX-37; one side's account |
| [Forged cookies, Data Protection package](https://github.com/dotnet/announcements/issues/395) | Apr 2026 | most | patch level and key replacement in `dotnet.md` |

## AI features and agents

| Source | Date | Read | Changed here |
| --- | --- | --- | --- |
| [The lethal trifecta](https://simonwillison.net/2025/Jun/16/the-lethal-trifecta/), S. Willison | Jun 2025 | full | the three-column table |
| [Talk on prompt injection](https://simonwillison.net/2025/Aug/9/bay-area-ai/), S. Willison | Aug 2025 | slides with notes; the talk was not recorded | images carry data out; allow-list with a redirect |
| [Agents rule of two](https://ai.meta.com/blog/practical-ai-agent-security/) | Oct 2025 | most | at most two of three, otherwise a person |
| [Agentic AI and security](https://martinfowler.com/articles/agentic-ai-security.html), K. Sietsma | Oct 2025 | first third | small sandboxed steps for the coding agent |
| [Prompt injection is not SQL injection](https://www.ncsc.gov.uk/blog-post/prompt-injection-is-not-sql-injection), NCSC | 2025 | part | limit damage instead of promising prevention |
| [OWASP prompt injection sheet](https://cheatsheetseries.owasp.org/cheatsheets/LLM_Prompt_Injection_Prevention_Cheat_Sheet.html) | live | part | Arabic and Latin-letter Arabic in the test texts |
| [OWASP LLM Top 10, 2026](https://github.com/GenAI-Security-Project/GenAI-LLM-Top10) | Aug 2026 | list of titles only | SX-43: shared search and spending |
| [Claude Code security](https://code.claude.com/docs/en/security.md) and [permissions](https://code.claude.com/docs/en/permissions.md) | live | most; part | SX-38, SX-39 |

## Standards and manuals

| Source | Date | Read | Changed here |
| --- | --- | --- | --- |
| [OWASP Top 10:2025](https://top10.owasp.org/2025/0x00_2025-Introduction/) | 2025 | introduction, A10 | order of the catalogue; SX-09 |
| [Multi-tenant sheet](https://cheatsheetseries.owasp.org/cheatsheets/Multi_Tenant_Security_Cheat_Sheet.html) | live | first half | SX-02; tests with the real role and reused connections |
| [PostgreSQL row security](https://www.postgresql.org/docs/current/ddl-rowsecurity.html) | live | part | owner and `FORCE` |
| [Supabase row security](https://supabase.com/docs/guides/database/postgres/row-level-security) | live | part | service key and `user_metadata` in SX-06 |
| [NIST SP 800-63B-4](https://pages.nist.gov/800-63-4/sp800-63b.html) | 2025 | password sections | 15 and 8 characters |
| [RFC 9700](https://datatracker.ietf.org/doc/html/rfc9700) | Jan 2025 | part | OAuth line in `authentication.md` |
| [Angular security](https://angular.dev/best-practices/security) | live | most | corrected: `ngCspNonce` with server rendering |
| [ASP.NET Core antiforgery](https://learn.microsoft.com/en-us/aspnet/core/security/anti-request-forgery) | live | part, then **measured** | SX-13 and its test |
| [EF Core query filters](https://learn.microsoft.com/en-us/ef/core/querying/filters) | live | most, then **measured** | SX-05 |
| [Forwarded headers change](https://learn.microsoft.com/en-us/aspnet/core/breaking-changes/8/forwarded-headers-unknown-proxies) | 2025 | most | SX-26 |
| [GitHub, removing sensitive data](https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/removing-sensitive-data-from-a-repository) | live | full | order of steps in `leaked-secret` |
| [GitHub Actions, secure use](https://docs.github.com/en/actions/reference/security/secure-use) | live | part | SX-32 |
| [npm 12](https://socket.dev/blog/npm-12) and [pnpm](https://pnpm.io/supply-chain-security) | Jul 2026; live | full; full | SX-31, SX-36 |

## Arabic

[IDOR](https://root-x.dev/blog/article/IDOR-Vulnerability), Ahmed Shibl, 2023, part; [Broken access control](https://3alam.pro/esc4n0r/articles/broken-access-control), Taha Abdelwahab, first section. They changed wording, not rules: access problems are explained with one person seeing another's data.

No video was watched. Where good sources disagree: `disagreements.md`.
