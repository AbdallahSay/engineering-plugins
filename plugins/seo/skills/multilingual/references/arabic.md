# Arabic search

## What is known and what is not

- In research systems, folding letter forms and stemming clearly improved Arabic searches in Arabic text, and did little when English questions searched Arabic text ([2002 study](https://cis.lmu.de/~fraser/pubs/fraser_sigir2002.pdf)). In its news corpus about 80% of the words with a hamza or madda on alef also occurred with a plain alef. A [survey](https://homepages.inf.ed.ac.uk/wmagdy/PDF/ArabicIR.pdf) recommends folding over correcting, because questions and documents then go wrong in the same way. A [2025 paper](https://www.informatica.si/index.php/informatica/article/view/9628/5870) finds that dialect questions often miss answers written in formal Arabic.
- Google does **not** publish how it treats alef and hamza forms, taa marbuta, alef maqsura, diacritics or dialect. Statements such as "Google sees أ and ا as the same" are guesses. Test in your own Search Console data.

## Spelling variants

| Variation | Example |
|---|---|
| Hamza on alef | أسعار، اسعار |
| Taa marbuta and haa | شاورمة، شاورمه |
| Yaa and alef maqsura | مصرى، مصري |
| Definite article | المنيو، منيو |
| Loan words | برجر، برغر، بيرجر |
| Digits | ١٠، 10 |
| Lengthened letters in chat | حلوووو |
| Persian or Urdu letters from some keyboards | ک، ی |
| Latin or Franco | menu، mashweyat |

What to do: correct spelling in the page, always. Use the common everyday word in title and heading. Do not add a line of misspellings. If Search Console shows a variant with many impressions and a poor position, use it once where it is natural, for example in an answer, and compare after several weeks.

```bash
node "${CLAUDE_PLUGIN_ROOT}/scripts/search-console.mjs" Queries.csv --brand "الاسم"
```

It groups variants; the folding is only for the report. Never store or display folded text.

**Your own site search** is where you control the folding: store a folded copy of each name (ا for أ إ آ, ي for ى, ه for ة, no diacritics or tatweel, one digit set), fold the question in the same way, and show the original. Index column and query code → `database`, `backend`.

## Formal or dialect

| Text | Register |
|---|---|
| Title, heading, category names | the word people type, even if it is everyday: "منيو", "عروض" |
| Body for a local consumer brand | light local wording is fine if it is the brand's voice |
| Several Arab countries | simple standard Arabic; local words where the product name differs |
| Legal, medical, financial | standard Arabic |

Words differ by country, so ask someone there: "مكرونة" and "معكرونة", "فراخ" and "دجاج", "طرابيزة" and "طاولة". A model's list of dialect words is a list of guesses until a person or data confirms it (SE-42).

## Translate the need, not the words

| English | Literal | What to check instead |
|---|---|---|
| near me | بالقرب مني | "قريب مني", or the area's name |
| best burger | أفضل برغر | "احسن برجر في" plus city |
| delivery | توصيل | "دليفري", "توصيل طلبات" |

The right column is a set of candidates to look up in autocomplete, not facts about volume.

## Addresses

Both work: `/منيو/مشويات` and `/menu/mashweyat`.

| | Arabic address | Latin address |
|---|---|---|
| In the browser bar | readable | readable |
| Copied into chat | often long `%D9%85…` | short |
| Printed, dictated | hard | easier |
| Bugs in old code | encoding twice, `Location` header | few |

Choose one for the site and keep it. Never change a live site only for this.

Rules for Arabic addresses:

- Encode as UTF-8 percent form in `href`, canonical, sitemap and `Location`. The same encoded form everywhere.
- Normalise to NFC before saving; remove diacritics, tatweel and invisible marks; hyphen between words.
- Unique index on the normalised value. "قهوة" and "قهوه" as two items need a visible difference or an ID.
- Do not fold ة to ه in the slug that people see.
- Test with a name that has an invisible right-to-left mark pasted from a phone.

```ts
export const arabicSlug = (name: string) =>
  name.normalize('NFC')
    .replace(/[\u064B-\u065F\u0670\u0640\u200B-\u200F\u202A-\u202E\u2066-\u2069]/g, '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, '-')
    .replace(/^-+|-+$/g, '');
```

An empty result is possible (a name of only symbols): fall back to the ID.

## On the page

- `<html lang="ar" dir="rtl">`, from the server. In a mixed line, wrap Latin names and numbers in `<bdi>`.
- Title with both scripts: put the Arabic first and the Latin brand last, separated by `|`. Check the real display, since direction can reorder punctuation.
- One digit style per site for people; always `0-9` in markup, addresses and data attributes.
- Text inside image menus cannot be found. Type it.
- Arabic line breaks and cuts: do not shorten descriptions in the middle of a word or a combined character; cut at a space.

## Transliterated names

A restaurant known as "المثال" and "El Methal" will be searched both ways. Put both in the visible text once (heading and "about" line), and in `alternateName`. On Business Profile use only the real-world name → `seo:local`.
