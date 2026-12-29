---
name: multilingual
description: 'Use for sites in more than one language or country, or any Arabic site: hreflang, language URLs, Arabic slugs, dialect or formal wording, Arabic keyword variants, x-default, translated pages. Triggers: "hreflang", "Arabic SEO", "English and Arabic version", "سيو عربي", "الموقع عربي وانجليزي", "فصحى ولا عامية", "رابط عربي".'
argument-hint: '[site or page]'
---

# Arabic and multilingual search

Goal: each language version is a complete page at its own address, found by people who search in that language. Reply in the user's language; code in English. Lead with the answer and keep it short: this page is a checklist for you, not an outline for the reply.

First read how the project chooses language today: path, cookie, header, query or a button that swaps text. Read its translation files and its rules on wording. Most problems start here, not in hreflang.

1. **Is there a second page at all?** If a button swaps text at the same address, only one language can be indexed. Decide whether search in the second language matters; if not, stop here and say so.
2. **Address.** Language in the path (`/ar/`, `/en/`) unless there are separate country sites. → `references/hreflang.md`
3. **Translate the main content,** titles, descriptions, alt text and markup, not only the menu and buttons. An untranslated page stays out of the other language's set.
4. **Connect the versions** with hreflang: complete, mutual, canonical addresses.
5. **Do not force a language.** No redirect by IP or `Accept-Language`; offer a visible link.
6. **Write Arabic from Arabic evidence.** → `references/arabic.md`
7. **Arabic only?** Then no hreflang is needed. Correct `lang`, `dir`, wording and addresses.

Layout, fonts and RTL code → `frontend`. Names on Business Profile → `seo:local`.

## Failures likely in this job

- SE-37 hreflang without a return link, or missing the page itself.
- SE-38 `ar-AR`, `en-UK`, `ar-EU`.
- SE-39 the shell is translated, the content is not.
- SE-40 redirect by browser language: crawlers see one version.
- SE-41 `/en/` still sends `lang="ar" dir="rtl"`.
- SE-42 Arabic queries invented by translating English ones.
- SE-25 canonical of the English page points to the Arabic one.

## Prove it

```bash
node "${CLAUDE_PLUGIN_ROOT}/scripts/check-page.mjs" https://www.example.com/ar/menu https://www.example.com/en/menu --hreflang
```

- Both answer 200 without cookies and without an `Accept-Language` header.
- Each lists both versions; canonical is itself; `lang`, `dir`, title and text agree.
- A page that exists in one language only: its pair is not listed, and the other address is 404.
- Add a test over all public routes that builds the hreflang set from data and asserts that it is mutual.
- A failure in one page usually means a wrong shared function: fix it there, not in the page.
- A native reader checks Arabic wording. Say when nobody has. Do not claim that hreflang raises ranking: it chooses which version is shown.
