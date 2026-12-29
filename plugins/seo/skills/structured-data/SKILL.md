---
name: structured-data
description: 'Use when adding, fixing or judging schema.org markup (JSON-LD): restaurant, menu, local business, product, offer, review stars, article, breadcrumb, event, FAQ. Knows which types still show rich results and which were retired. Triggers: "schema", "JSON-LD", "rich results", "stars in Google", "بيانات منظمة", "النجوم في جوجل", "سكيما".'
argument-hint: '[page or type]'
---

# Structured data

Goal: true, valid markup for features that still exist, generated from the same data as the visible page. Reply in the user's language; code in English. Lead with the answer and keep it short: this page is a checklist for you, not an outline for the reply.

First read the project's rules and find markup that already exists (`Grep` for `ld+json`, `schema.org`): extend it, do not add a second block about the same thing.

1. **Is there a feature?** → `references/status.md`. If a type shows nothing in search, say so before spending time. Do not trust memory: features were retired in 2025 and 2026.
2. **Is it allowed here?** Stars about your own business, on your own site, are not.
3. **Choose the most specific type** and fill the required properties, then the recommended ones that you really have. → `references/business-and-product.md`, `references/other-types.md`
4. **One source of data.** Build an object from the view model that renders the page, serialise it once, escape `<`. Prices and hours in markup must equal those on the page.
5. **Same markup in the server HTML**, not only after JavaScript: product data in particular.
6. **Leave out what you do not know.** An absent recommended property is a warning. An invented one is a violation.

## Failures likely in this job

- SE-01 promising FAQ, HowTo or search box results, all retired.
- SE-02 invented properties or types.
- SE-43 markup for things that are not on the page, or made-up ratings.
- SE-44 stars for your own restaurant or shop.
- SE-45 `"price": "120 EGP"`, Arabic digits, or no currency code.
- SE-46 JSON joined from strings: breaks on a quote, or lets a name inject a script.

## Prove it

```bash
node "${CLAUDE_PLUGIN_ROOT}/scripts/check-page.mjs" <page> [more pages]
```

- The script checks syntax, required properties, prices and hours. For public pages or pasted code the user can also run the [Rich Results Test](https://search.google.com/test/rich-results) (Google features) and the [schema.org validator](https://validator.schema.org/) (invented names). They send the content to an outside service, so ask before you submit anything unpublished.
- Compare three values by eye: name, price, hours in the markup against the page.
- Test data with a double quote, `</script>`, an Arabic name, no image and no price.
- When a check fails, correct the data or remove the property. Never fill it with a placeholder.
- Do not claim that rich results will appear. Google [gives no guarantee](https://developers.google.com/search/docs/appearance/structured-data/sd-policies). Search Console shows later whether items were valid and seen.
