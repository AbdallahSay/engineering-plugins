# Languages and markup: SE-37 to SE-46

### SE-37 One-way or incomplete hreflang

- **Writes:** the English page names the Arabic one, but not itself, and not the reverse. Or relative addresses.
- **Looks right because:** the tag is present.
- **Breaks:** the pair may be ignored.
- **Detect:** `check-page.mjs --hreflang`; `check-sitemap.mjs` for sets in the sitemap.
- **Correct:** one function builds the set from the record for all versions.
- **Control 2, check.** Documented ([localized versions](https://developers.google.com/search/docs/specialty/international/localized-versions)).

### SE-38 Codes that do not exist

- **Writes:** `ar-AR`, `en-UK`, `ar-ME` for "Middle East".
- **Looks right because:** they resemble locale names of other software.
- **Breaks:** `en-UK` is ignored; `ar-AR` is valid in form and means Argentina; `ME` is Montenegro.
- **Detect:** `check-page.mjs` finds malformed codes and `UK`, `EU`, `UN`. A valid but wrong country needs eyes.
- **Correct:** `ar`; a region only for a really different page.
- **Control 1, impossible** with a closed type, `type Hreflang = 'ar' | 'en' | 'x-default'`; else 2. Documented (same page).

### SE-39 Translates the shell, not the content

- **Writes:** translation keys for menu and buttons; `/en/` still shows Arabic dish names and descriptions.
- **Looks right because:** the visible frame changes.
- **Breaks:** two addresses with the same main text; the English page is a duplicate.
- **Detect:** `check-page.mjs` compares `lang` with the share of Arabic letters.
- **Correct:** publish a version only when the main text exists in it; no silent fallback to the other language on an indexable page.
- **Control 2, check.** Documented ([multi-regional sites](https://developers.google.com/search/docs/specialty/international/managing-multi-regional-sites)).

### SE-40 Redirects by browser language or country

- **Writes:** middleware that reads `Accept-Language` or the IP address and redirects.
- **Looks right because:** it feels helpful.
- **Breaks:** crawlers send no such header and come mostly from the US; one version is never seen. Shared links open in the wrong language.
- **Detect:** `scan-source.mjs`; request `/ar/…` with `Accept-Language: en` and expect 200.
- **Correct:** a visible link; at most a redirect on the bare root.
- **Control 2, check.** Documented ([locale-adaptive pages](https://developers.google.com/search/docs/specialty/international/locale-adaptive-pages)).

### SE-41 `lang` and `dir` stay fixed

- **Writes:** `<html lang="ar" dir="rtl">` in the template, changed by a browser script for English.
- **Looks right because:** after loading it is correct.
- **Breaks:** screen readers and browser translation; layout jumps.
- **Detect:** `check-page.mjs` prints both, and compares them with the text.
- **Correct:** set on the server for each route.
- **Control 2, check.** Judgement.

### SE-42 Arabic wording by translation

- **Writes:** "أفضل برغر بالقرب مني" as the main keyword, or a list of "Egyptian dialect keywords" from memory.
- **Looks right because:** it is grammatical.
- **Breaks:** nobody types it; the everyday word is missing from the page.
- **Detect:** ask for the source of each phrase: Search Console, autocomplete, customer messages.
- **Correct:** collect first; mark guesses; a native speaker from that country reads it.
- **Control 4, review.** No tool knows what people say in a place. Question: "Who said or typed this?" Judgement.

### SE-43 Markup for what is not there

- **Writes:** `"ratingValue": "4.8", "reviewCount": "127"` because the example had it.
- **Looks right because:** the validator is green.
- **Breaks:** false information; a manual action; possibly unlawful advertising.
- **Detect:** `scan-source.mjs` finds ratings as constants; `check-page.mjs` reports a rating that is not in the text.
- **Correct:** from real, visible reviews of this site, or not at all.
- **Control 2, check.** Documented ([guidelines](https://developers.google.com/search/docs/appearance/structured-data/sd-policies)).

### SE-44 Stars for the own business

- **Writes:** `aggregateRating` in the `Restaurant` on the restaurant's site, often with Google's rating.
- **Looks right because:** reviews are real and stars are wished for.
- **Breaks:** not eligible, widgets included.
- **Detect:** `check-page.mjs`.
- **Correct:** show reviews as normal content without rating markup.
- **Control 2, check.** Documented ([review snippets](https://developers.google.com/search/docs/appearance/structured-data/review-snippet)).

### SE-45 Price as people read it

- **Writes:** `"price": "١٢٠ ج.م"`, `"1,200"`, `"priceCurrency": "LE"`, or `toLocaleString('ar-EG')`.
- **Looks right because:** it equals the visible price.
- **Breaks:** invalid or wrong amount; the comma may be read as a decimal mark.
- **Detect:** `check-page.mjs`.
- **Correct:** `"1200.00"` and `"EGP"`, from minor units with the decimals of the currency.
- **Control 2, check;** level 1 with a typed function as the only way to make an offer. Documented ([merchant listing](https://developers.google.com/search/docs/appearance/structured-data/merchant-listing)).

### SE-46 JSON-LD from text pieces

- **Writes:** `` `{"name": "${item.name}"}` `` or `"name": "@Model.Name"` in a script element.
- **Looks right because:** it works for "Kebab".
- **Breaks:** `12" pizza` ends the string, and the whole block is lost. `</script><script>…` in a name runs as code: stored XSS.
- **Detect:** `scan-source.mjs`; `check-page.mjs` on a record named `12" </script> بيتزا`.
- **Correct:** serialise an object, escape `<` as `\u003c`. → `app-security`
- **Control 2, check;** add a test with that name. Judgement.
