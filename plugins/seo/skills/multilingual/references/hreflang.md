# Language versions and hreflang

## Address

| Structure | Choose when |
|---|---|
| `/ar/…`, `/en/…` | default for one business |
| `example.eg`, `example.sa` | separate businesses, prices and teams per country |
| `ar.example.com` | separate systems per language |
| `?lang=en` | avoid; easily lost, but indexable if it is linked |
| cookie or header only | not indexable |

Unprefixed default language (`/menu` and `/en/menu`) is fine if it is stable. Do not serve the same Arabic page at `/menu` and `/ar/menu`: redirect one.

## The set

On **every** version, the same complete list:

```html
<link rel="canonical" href="https://www.example.com/en/menu">
<link rel="alternate" hreflang="ar" href="https://www.example.com/ar/menu">
<link rel="alternate" hreflang="en" href="https://www.example.com/en/menu">
<link rel="alternate" hreflang="x-default" href="https://www.example.com/ar/menu">
```

- Includes the page itself. If A names B and B does not name A, the pair [may be ignored](https://developers.google.com/search/docs/specialty/international/localized-versions).
- Full addresses, each the canonical one, each answering 200 without redirect.
- Canonical stays within the language. English pointing to Arabic removes English.
- `x-default`: the version for everybody else, or a language choice page. Optional, but it also [helps to choose the canonical](https://goo.gle/sotr087-transcript) among grouped versions, so it must not contradict the others.
- HTML, HTTP header or sitemap are equal. Use one; two places drift apart.

## Same text, other market

From the same conversation: pages where only the shell is translated are meant to be grouped as duplicates; full translations are not. Pages that differ only in price or currency are hard, and one may be reported as canonical for the other. hreflang can still swap the address that is shown. So: make regional pages differ in facts (delivery, tax, phone, stock), or accept one page. An unexpected canonical between `ar-EG` and `ar-SA` is not by itself an error.

## Codes

Language is ISO 639-1; region, optional and second, is ISO 3166-1 alpha-2.

| Write | Not |
|---|---|
| `ar` | `ar-AR` (AR is Argentina) |
| `ar-EG`, `ar-SA` | `eg`, `sa` (region alone) |
| `en-GB` | `en-UK` |
| `en` for all English readers | `en-EU` |
| `es` or `es-MX` | `es-419` |

Use a region only if the page really differs: currency, delivery, law, phone. `ar-EG`, `ar-SA` and `ar-AE` with the same text are three duplicates to maintain. If you do have regional Arabic pages, also give a plain `ar`.

## From data

```ts
type Version = { lang: 'ar' | 'en'; path: string; published: boolean };

export function alternates(origin: string, versions: Version[], fallback: Version['lang'] = 'ar') {
  const live = versions.filter(v => v.published);
  if (live.length < 2) return [];
  const links = live.map(v => ({ hreflang: v.lang as string, href: new URL(v.path, origin).href }));
  const main = live.find(v => v.lang === fallback) ?? live[0];
  return [...links, { hreflang: 'x-default', href: new URL(main.path, origin).href }];
}
```

Called with the same record from both pages, the set is mutual by construction. Per-tenant languages: `published` comes from the tenant's data, not from the list of languages the platform supports.

## Choosing for the visitor

Google's crawler [sends no `Accept-Language`](https://developers.google.com/search/docs/specialty/international/locale-adaptive-pages) and mostly comes from US addresses. A redirect by country or language can hide the Arabic site from it, and annoys travellers and bilingual users.

- Show a text link: "English", "العربية", to the **same** page in the other language, as `<a href>`.
- Remember a choice in a cookie only for the bare root `/`, with a 302 and `Vary`.
- Never redirect a deep link.

## What Google uses

It [detects language from the visible text](https://developers.google.com/search/docs/specialty/international/managing-multi-regional-sites), not from `lang`; its engineers [say plainly](https://goo.gle/sotr078-transcript) that the attribute is ignored. `lang` still matters for screen readers, hyphenation, fonts and other software. Two languages side by side on one page make detection hard; one main language per page, dish names in a second script are fine.

Google may show [machine-translated results](https://developers.google.com/search/docs/appearance/translated-results) for your page in another language. That does not replace a real version.

Bing: its public guidance also shows hreflang on [regional pages](https://blogs.bing.com/webmaster/2025/12/Does-Duplicate-Content-Hurt-SEO-and-AI-Search-Visibility/); older reports say it relies more on `content-language`. Unverified here; sending `Content-Language: ar` is harmless.

## Pages to test

1. Same page in both languages, compared.
2. A page published in one language.
3. Page 2 of a list (its alternate is page 2, if both have it).
4. A detail page with different slugs in each language.
5. 404 and `noindex` pages: no hreflang.
6. Address with `?utm_source=x`: links stay clean.
