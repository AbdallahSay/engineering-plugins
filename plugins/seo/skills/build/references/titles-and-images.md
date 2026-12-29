# Titles, descriptions, headings, images

## Title

Formula: what this page is, then what tells it apart, then the brand. `Mixed grill and kebab menu, Nasr City | Example Grill`.

| Problem | Result | Fix |
|---|---|---|
| "Home", "Menu", brand only | not distinguishable | say what is on the page |
| Same title on many pages | Google may write its own | add the differing fact, not a number |
| List of keywords | may be replaced; looks like spam | one natural phrase |
| Title in English, page in Arabic | may be replaced | same language and script as the content |
| Old year or price | wrong promise | generate from data or leave out |

There is [no length limit](https://developers.google.com/search/docs/appearance/title-link); display is cut to the available width. Put the distinguishing words first and stop. "60 characters" is a rule of thumb, not a requirement, so do not fail a build on it.

Generated titles need a rule for every missing field, or you ship `undefined | Example` or ` - , Cairo`:

```ts
export const pageTitle = (name: string, area: string | null, brand: string) =>
  [[name, area].filter(Boolean).join(', '), brand].filter(Boolean).join(' | ');
```

## Description

Not a ranking factor by itself; it may become the snippet. Write what the visitor will find, with a concrete fact. Generating it from page data is fine if each is different. A missing one is better than the same one everywhere: Google then [picks text from the page](https://developers.google.com/search/docs/appearance/snippet).

## Headings

One main heading that agrees with the title. Google says the [number and order of headings](https://developers.google.com/search/docs/fundamentals/seo-starter-guide) are not a ranking matter; keep a logical order for screen readers. Do not choose heading levels for their size.

## What controlled tests found

| Change | Measured | Meaning |
|---|---|---|
| Sales phrase removed from long product titles, 15,000 pages, 22 days | [+6.6% clicks](https://www.semrush.com/blog/seo-split-test-result-shortening-title-tags-on-product-pages/), impressions unchanged | a clearer title wins clicks, not rank |
| Over-long descriptions removed from shop lists | [+4.2%](https://www.searchpilot.com/resources/case-studies/removing-meta-descriptions), significant only at 90% | no description beats a bad one |
| First `h2` became the missing `h1` on travel lists | [+4.5%](https://www.searchpilot.com/resources/case-studies/does-changing-an-h2-to-an-h1-improve-organic-traffic); an earlier, smaller test showed nothing | see below |

Published by companies that sell testing, one site each. On headings they disagree with Google's statement above. What decides: if a whole template has no main heading, adding it is cheap and right for people anyway. Rewriting correct headings for rank is not worth a task. Never quote these percentages as a forecast.

## Site name and icon

- The [site name](https://developers.google.com/search/docs/appearance/site-names) comes mainly from `WebSite` markup on the home page of a domain or subdomain. A tenant in a subfolder cannot have its own; one on a subdomain can.
- [Favicon](https://developers.google.com/search/docs/appearance/favicon-in-search): one per host, square, linked from the home page, crawlable.

## Sharing previews

`og:title`, `og:description`, `og:image` (full address), `og:url` (the canonical). They are for chat and social apps, which mostly do not run scripts, so they must be in the server HTML. Not a ranking factor. In WhatsApp-first markets the preview is often seen more than the result page: check it with a real message to yourself.

## Images

- Meaningful images are `<img>` or `<picture>` with a normal `src`. [CSS backgrounds are not indexed](https://developers.google.com/search/docs/appearance/google-images).
- `alt` says what the picture shows for someone who cannot see it: `Mixed grill plate with rice and tahini`. Decorative: `alt=""`. An alt that repeats the neighbouring heading adds noise. A photo inside a link: the alt is the link text.
- Do not generate alt text from file names, and do not guess the contents of a photo you have not seen.
- Always `width` and `height`, or reserved space in CSS.
- The largest image above the fold: not lazy, `fetchpriority="high"`, right size through `srcset`. Others: `loading="lazy"`. Details → `frontend`.
- Stable file addresses. A signed address that expires cannot be indexed and breaks previews.
- Text inside images (a menu photo, a price list) is not reliably searchable, not accessible and not translatable. Put the same text in the page.
- Prefer unique photos. Stock pictures of someone else's dish mislead customers.

## Check

`check-page.mjs` on five pages of each template together: it lists shared titles and descriptions, missing headings, alt and sizes. Then read the titles aloud as a list of search results: could a stranger choose the right one?
