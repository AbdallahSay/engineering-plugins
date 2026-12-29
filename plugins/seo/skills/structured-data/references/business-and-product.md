# Restaurants, local businesses, products

## Local business

Required: `name`, `address`. Useful: `geo` (at least five decimals), `telephone` with country code, `url`, `openingHoursSpecification`, `image`, `priceRange` (under 100 characters), `servesCuisine`, `menu`. [Google's page](https://developers.google.com/search/docs/appearance/structured-data/local-business).

```json
{
  "@context": "https://schema.org",
  "@type": "Restaurant",
  "@id": "https://www.example.com/branches/nasr-city#restaurant",
  "name": "مشويات المثال",
  "url": "https://www.example.com/branches/nasr-city",
  "telephone": "+20 2 5550 0100",
  "image": ["https://www.example.com/images/nasr-city-1200.jpg"],
  "servesCuisine": ["Egyptian", "Grill"],
  "menu": "https://www.example.com/menu",
  "address": {
    "@type": "PostalAddress",
    "streetAddress": "10 Example Street",
    "addressLocality": "Cairo",
    "addressCountry": "EG"
  },
  "openingHoursSpecification": [
    { "@type": "OpeningHoursSpecification", "dayOfWeek": ["Saturday", "Sunday", "Monday", "Tuesday", "Wednesday", "Thursday"], "opens": "12:00:00", "closes": "02:00:00" },
    { "@type": "OpeningHoursSpecification", "dayOfWeek": "Friday", "opens": "13:30:00", "closes": "02:00:00" }
  ]
}
```

| Detail | Rule |
|---|---|
| Open after midnight | one entry: opens 12:00, closes 02:00. Do not split at midnight |
| Open all day | `00:00:00` to `23:59:00` |
| Closed that day | both `00:00:00` |
| Ramadan, holidays | extra entry with `validFrom` and `validThrough` |
| Several branches | one page, one object and one `@id` each; the brand is an `Organization` |
| Delivery only, no visits | no `LocalBusiness` with an invented address |
| Type | most specific that fits: `CafeOrCoffeeShop`, `Bakery`, `Dentist`. Two types as an array; `additionalType` is not supported by Google |
| Many tenants | every value from the tenant row. A test must prove that two tenants differ (SE-36) |

**No own stars.** Reviews about a business, on a site that the business controls, are [not eligible](https://developers.google.com/search/docs/appearance/structured-data/review-snippet), and that includes a widget with Google or Facebook reviews. Show reviews to visitors if you like, without rating markup.

## Menu, optional

Valid schema.org, no documented Google display. Keep it small, and only when generated from the data:

```json
{
  "@context": "https://schema.org",
  "@type": "Menu",
  "inLanguage": "ar",
  "hasMenuSection": [{
    "@type": "MenuSection",
    "name": "مشويات",
    "hasMenuItem": [{
      "@type": "MenuItem",
      "name": "مشكل مشوي",
      "offers": { "@type": "Offer", "price": "320.00", "priceCurrency": "EGP" }
    }]
  }]
}
```

`Restaurant.hasMenu` may hold this object; Google's own documentation names `menu` with an address. For a 200-dish menu the block can become larger than the visible page: weigh it.

## Product

| | Product snippet | Merchant listing |
|---|---|---|
| Page | reviews or informs about a product | the visitor can buy it here |
| Required | `name` and one of `offers`, `review`, `aggregateRating` | `name`, `image`, `offers` with `price` above 0 and `priceCurrency` |
| Offer type | `Offer` or `AggregateOffer` | `Offer` |

Sources: [snippet](https://developers.google.com/search/docs/appearance/structured-data/product-snippet), [merchant listing](https://developers.google.com/search/docs/appearance/structured-data/merchant-listing).

```json
{
  "@context": "https://schema.org",
  "@type": "Product",
  "name": "Steel kettle 1.7 L",
  "image": ["https://www.example.com/images/kettle-1200.jpg"],
  "sku": "KT-17",
  "brand": { "@type": "Brand", "name": "Example" },
  "offers": {
    "@type": "Offer",
    "url": "https://www.example.com/product/1842-steel-kettle",
    "price": "899.00",
    "priceCurrency": "EGP",
    "availability": "https://schema.org/InStock"
  }
}
```

- `price` is digits with a dot. `priceCurrency` is ISO 4217: `EGP`, `SAR`, `AED`, never `ج.م`, `LE` or `SR`.
- Show the price that the page shows to an anonymous visitor in the same country, tax handled the same way. A price from cache in the markup and a live one on the page is the usual mismatch.
- Discount: `price` is what is paid now. The old price goes into a `priceSpecification` with type strikethrough, as on Google's page.
- Sold out: `https://schema.org/OutOfStock`. Do not delete the offer.
- `priceValidUntil` only with a real end date; a past date can hide the offer.
- Variants: `ProductGroup` if each has an address; read the current page first.
- `gtin` only if it is on the package. Never generate one.
- Category pages: no `Product` for the whole list.

## Generate it

```ts
type OfferView = { priceMinor: number; currency: 'EGP' | 'SAR' | 'AED' | 'USD'; inStock: boolean };

export const offerSchema = (o: OfferView) => ({
  '@type': 'Offer',
  price: (o.priceMinor / 100).toFixed(2),     // not toLocaleString: it writes separators or Arabic digits
  priceCurrency: o.currency,
  availability: `https://schema.org/${o.inStock ? 'InStock' : 'OutOfStock'}`,
});
```

Currencies with three decimals (KWD, BHD, OMR, JOD) divide by 1,000: take the number of decimals from the currency, do not assume 100.
