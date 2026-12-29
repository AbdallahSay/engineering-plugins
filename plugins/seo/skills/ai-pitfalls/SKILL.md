---
name: ai-pitfalls
description: 'Use before calling any SEO or public page work finished, when reviewing SEO code or advice written by an AI, or when a script prints an [SE-nn] ID. Lists 57 known AI mistakes with detection, fix and control. Triggers: "is it really done", "check the AI''s SEO work", "SE-17", "راجع شغل الـ AI", "متأكد إنه خلص؟".'
argument-hint: '[SE-nn, diff or finished task]'
---

# Mistakes that AI makes in SEO work

Goal: catch what compiles, looks fine in a browser, and still fails in search. Reply in the user's language. Lead with the answer and keep it short: this page is a checklist for you, not an outline for the reply.

## Use

- **An ID** such as SE-17: `Grep` for `### SE-17` in `references/`, read that entry only.
- **Before "done"**: run the five checks below, then read the group that matches the work.
- **A review of somebody else's result**: `references/coverage.md` has all entries with severity and control in one table.

| Group | IDs | File |
|---|---|---|
| Old or invented knowledge | 01 to 08 | `references/knowledge.md` |
| Works in the browser, not in the HTML | 09 to 16 | `references/invisible-work.md` |
| Status, addresses, indexing | 17 to 27, 57 | `references/urls-and-index.md` |
| Sitemaps, caches, tenants | 28 to 36 | `references/sitemaps-and-tenants.md` |
| Languages and markup | 37 to 46 | `references/languages-and-markup.md` |
| Claims and conduct | 47 to 56 | `references/conduct.md` |

## Five checks before "done"

1. **Restate the request** as a list, with everything added during the conversation. Tick only what has evidence (SE-53).
2. **Raw HTML** of two pages per changed template, from the production build:

```bash
node "${CLAUDE_PLUGIN_ROOT}/scripts/check-page.mjs" <page A> <page B> --expect "<text from the database>"
```

3. **The unhappy address:** `--status 404` for an unknown one; what happens when the data source fails?
4. **The source and the lists:** `scan-source.mjs <folder>`, and `check-sitemap.mjs <sitemap> --sample 10` if addresses, robots or visibility changed.
5. **The diff:** changed addresses, weakened tests, files outside the task (SE-52, SE-54).

## Controls

Each entry names the strongest control that is available:

1. **Impossible**: a type, constraint or framework setting prevents it.
2. **Check**: a script here, a compiler, a validator or CI finds it.
3. **Test**: a test in the project finds it.
4. **Review**: only a question to a person; the entry says why nothing stronger exists.

When you fix one of these, add the control as well. A fix without it returns with the next change.

## Known limits

- This plugin lowers the number of mistakes; it does not remove them all.
- The scripts match patterns in HTML and source. They do not run JavaScript, do not see rankings, and miss mistakes written in an unusual way. No lead is not proof of quality.
- Whether content is true, useful or well written in Arabic needs a person.
- Rules change. Facts were checked in December 2026; the retired types and AI crawlers change fastest.
- Entries marked "judgement" come from professional experience, not from a published source.

## Prove it

Report as: checked with which command and what result; not checked and why; assumptions. "Should work" is not a result.
