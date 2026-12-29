# Free sources, and what their rules allow

Terms read on 2026-12-28. They change: open the link again before a new collection. This is not legal advice.

## Good first sources

1. **A walk.** The best list for a neighbourhood product: you see the pain, the hours and who is in charge. Source `visit` or `owner-observation`, with the date.
2. **The business itself.** Its website, its public page, its shop sign. Read it like a customer, one at a time.
3. **Introductions**, business associations, landlords of food courts, suppliers. Ask them to introduce you, not to hand over a list.
4. **OpenStreetMap.** Open data under the ODbL: you may store and use it, you must credit "© OpenStreetMap contributors", and if you share a database made from it, it stays under the ODbL ([copyright page](https://www.openstreetmap.org/copyright)).
5. **Overture Maps places.** Monthly open releases with name, category, phones, websites, a `confidence` value from 0 to 1 that says only how likely the place exists, and an operating status ([guide](https://docs.overturemaps.org/guides/places/), [schema](https://docs.overturemaps.org/schema/reference/places/place/)). The licence differs per source: see [attribution](https://docs.overturemaps.org/attribution/).

Coverage is uneven. One test box in central Cairo returned 50 cafes and restaurants, of which 7 had a phone and 5 a check date. So open data gives names to visit, rarely a contact list.

### A small Overpass query

Run it by hand on a public Overpass page. The box is south, west, north, east; keep it to one district.

```text
[out:json][timeout:25];
nwr["amenity"~"^(cafe|restaurant)$"](30.040,31.225,30.050,31.240);
out tags center;
```

The public server asks for moderate use: about 10,000 requests and 1 GB a day as an upper guide ([Overpass manual](https://dev.overpass-api.de/overpass-doc/en/preface/commons.html)). Do not use Nominatim for this: its policy forbids downloading all places of a type and allows one request a second ([policy](https://operations.osmfoundation.org/policies/nominatim/)). The query sends the box to a third-party server, so tell the user first.

## Not for building a list

| Source | What its rules say | So |
| --- | --- | --- |
| Google Maps, Places API | [Terms](https://cloud.google.com/maps-platform/terms) §3.2.3 forbid copying and saving business names, addresses or reviews; [place IDs](https://developers.google.com/maps/documentation/places/web-service/policies) are the main thing you may keep. The [user terms](https://maps.google.com/help/terms_maps/) forbid mass download and use for lists of businesses | look up the way to a visit; take the data from the business itself |
| Facebook, Instagram | [Automated collection](https://www.facebook.com/legal/automated_data_collection_terms) needs written permission | a person reads a public business page; no tool, no login on Claude's side |
| LinkedIn | [User agreement](https://www.linkedin.com/legal/user-agreement) §8.2 forbids scraping, bots and copying or downloading contacts | the user may look and write by hand, within its rules |
| TikTok | [Terms](https://www.tiktok.com/legal/page/row/terms-of-service/en) §4.4 forbid scraping, by hand or by bots | same |
| Paid lead tools, bought lists | people on them did not agree to hear from you; Google tells senders [not to buy addresses](https://support.google.com/a/answer/81126) | do not use |
| Delivery apps, directories | each has its own terms | read them first; unclear means no |

`robots.txt` is a request to crawlers and cannot enforce anything ([Google's introduction](https://developers.google.com/search/docs/crawling-indexing/robots/intro)). Respect it anyway, and never pass a login, a captcha or a rate limit.
