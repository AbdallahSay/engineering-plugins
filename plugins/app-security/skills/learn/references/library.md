# Application security library

Links checked on 2026-12-28. ★ = start here. † = found by search, not vetted for quality.

## Standards and checklists

- ★ [OWASP Top 10:2025](https://owasp.org/Top10/2025/): what goes wrong most
- [OWASP API Security Top 10](https://owasp.org/API-Security/editions/2023/en/0x11-t10/): mostly authorisation failures
- [OWASP ASVS](https://owasp.org/www-project-application-security-verification-standard/): testable requirements; use level 1 or 2 as a checklist
- [Web Security Testing Guide](https://owasp.org/www-project-web-security-testing-guide/)
- [NIST SP 800-63B](https://pages.nist.gov/800-63-4/sp800-63b.html): modern rules for passwords and sessions

## Threat modelling

- ★ [Threat Modeling Manifesto](https://www.threatmodelingmanifesto.org/)
- [Threat modelling cheat sheet](https://cheatsheetseries.owasp.org/cheatsheets/Threat_Modeling_Cheat_Sheet.html) · [Abuse case cheat sheet](https://cheatsheetseries.owasp.org/cheatsheets/Abuse_Case_Cheat_Sheet.html)
- [A guide to threat modelling for developers](https://martinfowler.com/articles/agile-threat-modelling.html), Jim Gumbley

## Access control and sessions

- ★ [Access control, with labs](https://portswigger.net/web-security/access-control), PortSwigger
- [Authorisation](https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html) · [Multi-tenant security](https://cheatsheetseries.owasp.org/cheatsheets/Multi_Tenant_Security_Cheat_Sheet.html) · [Authentication](https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html) · [Session management](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html) · [Forgot password](https://cheatsheetseries.owasp.org/cheatsheets/Forgot_Password_Cheat_Sheet.html)
- [OAuth 2.0 for browser-based applications](https://datatracker.ietf.org/doc/draft-ietf-oauth-browser-based-apps/)

## User interface

- ★ [Cross-site scripting, with labs](https://portswigger.net/web-security/cross-site-scripting) · [DOM-based](https://portswigger.net/web-security/dom-based) · [CSRF](https://portswigger.net/web-security/csrf) · [Clickjacking](https://portswigger.net/web-security/clickjacking), PortSwigger
- ★ [Angular security](https://angular.dev/best-practices/security)
- [React: dangerously setting inner HTML](https://react.dev/reference/react-dom/components/common#dangerously-setting-the-inner-html) · [React Server Components security notice, 2025](https://react.dev/blog/2025/12/03/critical-security-vulnerability-in-react-server-components)
- [Mitigate XSS with a strict CSP](https://web.dev/articles/strict-csp) · [CSP on MDN](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/CSP) · [CSP Evaluator](https://csp-evaluator.withgoogle.com/) · [Trusted Types](https://web.dev/articles/trusted-types)
- [XSS prevention](https://cheatsheetseries.owasp.org/cheatsheets/Cross_Site_Scripting_Prevention_Cheat_Sheet.html) · [CSRF prevention](https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html) · [Unvalidated redirects](https://cheatsheetseries.owasp.org/cheatsheets/Unvalidated_Redirects_and_Forwards_Cheat_Sheet.html) · [Third-party JavaScript](https://cheatsheetseries.owasp.org/cheatsheets/Third_Party_Javascript_Management_Cheat_Sheet.html)
- [DOMPurify](https://github.com/cure53/DOMPurify)

## Server and .NET

- ★ [ASP.NET Core security](https://learn.microsoft.com/en-us/aspnet/core/security/)
- [Resource-based authorisation](https://learn.microsoft.com/en-us/aspnet/core/security/authorization/resourcebased) · [Antiforgery](https://learn.microsoft.com/en-us/aspnet/core/security/anti-request-forgery) · [Preventing open redirects](https://learn.microsoft.com/en-us/aspnet/core/security/preventing-open-redirects) · [Proxies](https://learn.microsoft.com/en-us/aspnet/core/host-and-deploy/proxy-load-balancer) · [Data Protection](https://learn.microsoft.com/en-us/aspnet/core/security/data-protection/configuration/overview)
- [File upload](https://cheatsheetseries.owasp.org/cheatsheets/File_Upload_Cheat_Sheet.html) · [SSRF prevention](https://cheatsheetseries.owasp.org/cheatsheets/Server_Side_Request_Forgery_Prevention_Cheat_Sheet.html) · [Secrets management](https://cheatsheetseries.owasp.org/cheatsheets/Secrets_Management_Cheat_Sheet.html) · [Logging](https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html)

## Supply chain

- [SLSA](https://slsa.dev/) · [Secure use of GitHub Actions](https://docs.github.com/en/actions/reference/security/secure-use)

## Security of AI assistants and AI features

- ★ [The lethal trifecta](https://simonwillison.net/2025/Jun/16/the-lethal-trifecta/), Simon Willison: the one idea to remember
- [Agentic AI and security](https://martinfowler.com/articles/agentic-ai-security.html), Korny Sietsma · [Agents rule of two](https://ai.meta.com/blog/practical-ai-agent-security/), Meta · [Prompt injection is not SQL injection](https://www.ncsc.gov.uk/blog-post/prompt-injection-is-not-sql-injection), NCSC
- [OWASP LLM Top 10, 2026](https://github.com/GenAI-Security-Project/GenAI-LLM-Top10) · [Prompt injection prevention](https://cheatsheetseries.owasp.org/cheatsheets/LLM_Prompt_Injection_Prevention_Cheat_Sheet.html)
- Arabic: † [LLM security and prompt injection](https://introl.com/ar/blog/llm-security-prompt-injection-defense-production-guide-2025), a company's guide, partly read; it follows the 2025 list

## Incidents worth reading

- ★ [Cloudflare, Thanksgiving 2023](https://blog.cloudflare.com/thanksgiving-2023-security-incident/) · [CircleCI, January 2023](https://circleci.com/blog/jan-4-2023-incident-report/): leaked and forgotten credentials
- [PostHog, npm worm](https://posthog.com/blog/nov-24-shai-hulud-attack-post-mortem): one workflow setting · [Next.js middleware bypass](https://vercel.com/blog/postmortem-on-next-js-middleware-bypass)

## Papers

- [Do Users Write More Insecure Code with AI Assistants?](https://arxiv.org/abs/2211.03622), 2022 · [Package hallucinations](https://arxiv.org/abs/2406.10279), 2024 · [Design patterns for LLM agents](https://arxiv.org/abs/2506.08837), 2025
- [CSP Is Dead, Long Live CSP!](https://research.google/pubs/csp-is-dead-long-live-csp-on-the-insecurity-of-whitelists-and-the-future-of-content-security-policy/), 2016: why host lists fail and nonces work

## Practice

- ★ [Web Security Academy](https://portswigger.net/web-security): free, interactive
- [OWASP Juice Shop](https://owasp.org/www-project-juice-shop/): a deliberately broken shop to run locally

## Arabic articles

- † [IDOR](https://root-x.dev/blog/article/IDOR-Vulnerability), Ahmed Shibl · † [Broken access control](https://3alam.pro/esc4n0r/articles/broken-access-control), Taha Abdelwahab

## Videos

Not studied: found by page and title only.

- English: † [OWASP Top 10 (2025) playlist](https://www.youtube.com/playlist?list=PLrY_AbzZGqt-FVKBpXtfiybUJDV00V-uR) · † [OWASP API Security Top 10 course](https://www.youtube.com/watch?v=YYe0FdfdgDU)
- Arabic: † [Application Security playlist](https://www.youtube.com/playlist?list=PLhgtN5PV5kNSSzexP3wnRuwkLD2X6p_bE) · † [OWASP Top 10 explained](https://www.youtube.com/watch?v=Z3gDVZuCI3s)
