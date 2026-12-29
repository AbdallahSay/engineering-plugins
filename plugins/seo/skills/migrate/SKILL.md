---
name: migrate
description: 'Use before launching a site or changing live addresses: new domain, http to https, subdomain or folder move, new framework or CMS, slug changes, redesign, language paths, hosting move. Redirect maps, rollback. Triggers: "site migration", "change domain", "redirect old URLs", "go live", "نقل الموقع", "تغيير الدومين", "قبل الإطلاق سيو".'
argument-hint: '[what is moving]'
---

# Launch and migrate

Goal: every old address that matters leads in one step to its equivalent, nothing unfinished is public, and nothing finished is blocked. Reply in the user's language; code in English. Lead with the answer and keep it short: this page is a checklist for you, not an outline for the reply.

Ask first whether addresses must change. If the reason is taste, keep them: a move costs weeks of unstable traffic and rarely gains anything by itself.

1. **Classify.** → `references/moves.md`

| Change | Redirects | Change of Address tool |
|---|---|---|
| New site | none | no |
| New hosting, same addresses | none | no |
| Redesign, same addresses | none, but compare content | no |
| Paths, slugs, language folders | 301 per address | no |
| http to https, www | 301, one rule | no |
| New domain or subdomain | 301 per address | yes |

2. **Record the present** before touching it: addresses, titles, canonicals, status, traffic, Search Console export. Without it nobody can say later what was lost.
3. **Map** old to new, one to one. No equivalent: 404 or 410, not the home page.
4. **Change one thing at a time.** Domain today, design next month. Otherwise a drop has no findable cause.
5. **Rehearse** on a protected copy with the real map. → `references/launch-checklist.md`
6. **Release** at a quiet time, with a rollback that has been tried and a named person who decides.
7. **Watch** for weeks, with thresholds agreed beforehand.

DNS, deployment and production switches need the owner's explicit approval at that moment. Prepare, show, and wait.

## Failures likely in this job

- SE-24 `noindex` or `Disallow: /` from staging goes live, or staging is open.
- SE-21 everything redirected to the home page.
- SE-19 302 for a permanent move. SE-20 chains from the previous migration.
- SE-54 slugs changed as a side effect of a refactoring.
- SE-31 the new sitemap lists old or redirected addresses.
- SE-51 the redirect was written in the application, while the proxy answers first.

## Prove it

- Test the whole map, not samples: each old address gives exactly one 301 or 308, and the target gives 200 with itself as canonical.

```bash
node "${CLAUDE_PLUGIN_ROOT}/scripts/check-page.mjs" https://www.example.com/ https://www.example.com/menu
node "${CLAUDE_PLUGIN_ROOT}/scripts/check-sitemap.mjs" https://www.example.com/sitemap.xml --sample 30
```

- Run them on the public address right after release; a proxy, CDN or environment setting can differ from the rehearsal.
- If a blocking check fails (site-wide `noindex`, blocked robots.txt, 5xx, redirects failing), roll back or fix within the hour. For single addresses, fix forward.
- Do not claim "no traffic was lost" before several weeks of data, compared with the same weeks a year ago.
