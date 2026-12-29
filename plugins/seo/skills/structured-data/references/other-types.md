# Other types

Open Google's page for the type before writing; required properties change. Links are in the [gallery](https://developers.google.com/search/docs/appearance/structured-data/search-gallery).

## Breadcrumbs

```json
{
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  "itemListElement": [
    { "@type": "ListItem", "position": 1, "name": "Menu", "item": "https://www.example.com/menu" },
    { "@type": "ListItem", "position": 2, "name": "Grills" }
  ]
}
```

At least two items; `item` may be missing only on the last. Use the path a visitor would take, not a copy of the folders. Addresses must be the canonical ones. Show the same path on the page. [Documentation](https://developers.google.com/search/docs/appearance/structured-data/breadcrumb).

## Organization and site name

On the home page, one graph:

```json
{
  "@context": "https://schema.org",
  "@graph": [
    { "@type": "Organization", "@id": "https://www.example.com/#org", "name": "Example", "url": "https://www.example.com/", "logo": "https://www.example.com/logo-512.png", "sameAs": ["https://www.instagram.com/example"] },
    { "@type": "WebSite", "@id": "https://www.example.com/#site", "name": "Example", "url": "https://www.example.com/", "publisher": { "@id": "https://www.example.com/#org" } }
  ]
}
```

`sameAs`: only profiles that the organisation owns. `alternateName` can hold the Arabic or Latin spelling of the name. No `SearchAction`; its feature is gone.

## Article

No property is required. Worth having: `headline`, `image`, `datePublished`, `dateModified` with time zone, `author` as `Person` with a `url` to a real profile. Do not put "Admin", or the company as a `Person`. Change `dateModified` only with a real edit. The visible date must agree.

## Event

Required: `name`, `startDate`, `location` with an address. Include the time zone offset in `startDate`. One page per event; for a cancelled one keep the page and set `eventStatus`. Discounts and "Ramadan offer" are not events. [Documentation](https://developers.google.com/search/docs/appearance/structured-data/event).

## Recipe

Required: `name`, `image`. A dish on a restaurant menu is not a recipe. [Documentation](https://developers.google.com/search/docs/appearance/structured-data/recipe).

## Reviews of other things

A single `Review` needs `author` (a real name under 100 characters), `reviewRating.ratingValue`, and `itemReviewed` unless it is nested in the reviewed item. An `AggregateRating` needs `ratingValue` and one of `ratingCount` or `reviewCount`. If the scale is not 1 to 5, give `bestRating`. Write decimals with a dot.

- Ratings must come from users of this site, not be copied from another.
- The number is visible on the page.
- Zero reviews: leave the whole object out. `ratingValue: 0` or `ratingCount: 0` is invalid.

## Questions and answers

- `QAPage`: one user question, where users can post answers. Not an FAQ and not a support article.
- `FAQPage`: no display any more. Visible questions remain useful to visitors when they are real ones; the markup is optional.

## Job posting

Remove it, or set `validThrough` and return 404 or 410, as soon as the job is filled. Expired jobs that stay open can lead to a manual action. Only for a single job, not a list.

## Video

Google shows video results for pages where the video is the main content. Needs a thumbnail that can be crawled and a stable address. An embedded player that loads after a click may hide it.

## Combining objects

- One block with `@graph`, or several blocks: both fine. Link with `@id`.
- `@id` is a stable identifier, not a page that must open. Use the canonical address plus a fragment.
- If a plugin and your code both write `Product`, remove one. Two prices for one product is worse than none.

## Check before finishing

1. Valid JSON after rendering with difficult names (quotes, `<`, emoji, Arabic).
2. Each property is on the type's schema.org page. `ingredients`, `cuisine` or `openingTime` sound right and do not exist under those names: they are `recipeIngredient`, `servesCuisine` and `openingHoursSpecification`.
3. Nothing in the markup that the page does not show.
4. Absolute addresses, no `localhost`, no expired image links.
5. The other language version has its own names and `inLanguage`.
