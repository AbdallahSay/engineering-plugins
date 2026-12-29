# Finding the cause of a drop

[Google's own guide](https://developers.google.com/search/docs/monitor-debug/debugging-search-traffic-drops) starts with the shape of the curve. Do the same.

## Shape

| Curve | Think first of |
|---|---|
| Cliff in one day, all pages | `noindex`, robots.txt, 5xx, firewall, wrong DNS, manual action, tracking broken (analytics only) |
| Cliff, one type of page | release of that template, retired rich result |
| Slope over weeks | competitors, ageing content, slow de-indexing after a mistake |
| Step at a known update | ranking change: [status page](https://status.search.google.com/products/rGHU1u87FJnkP6W2GwMi/history) |
| Same dip as last year | season |
| Analytics falls, Search Console does not | consent banner, tag, bot filter |
| Search Console falls, bookings do not | lost queries had no value, or data error |

## Which number

```text
Impressions down, position same      less demand, or fewer pages indexed, or a display ended
Impressions down, position down      ranking or indexing
Impressions same, position down      competitors, content, or a page swap for the query
Impressions and position same, clicks down   result page changed: AI answer, map, ads, other snippet
Impressions up, position down, clicks same   new weak queries; often no problem at all
```

## Procedure

1. Two periods of the same length, whole weeks, outside holidays. Also last year.
2. Web search only; then images, Discover and News by themselves.
3. Brand and other. Brand falling means demand, reputation or a broken site. Other falling means search.
4. By page: does one folder hold most of the loss?
5. By query within that folder: did another page of yours take over?
6. By country and device: one country suggests hreflang or hosting; mobile only suggests a mobile template.
7. For the top five lost pages: status, canonical, `noindex`, content now against the archived or previous build, index state.
8. List what was released in the 14 days before.

Stop when one cause explains the time, the place and the number. A cause that explains only one of them is a candidate.

## After a ranking update

- Wait until it has finished rolling out, plus a week, before comparing ([core updates](https://developers.google.com/search/docs/appearance/core-updates)).
- A small change in position needs no action. A large one asks for an honest comparison of the content with those that now appear.
- There is no "core update fix". Avoid quick changes such as removing random elements.
- Recovery can take months, and may not come. Say so.

## Worked example (invented numbers)

Clicks down 38% in week 20. Brand flat. Loss is 91% in `/menu/*`; branch pages are stable. Position for these queries unchanged, impressions down. That points to pages missing from the index, not to ranking. Indexing report: "Excluded by noindex" rose since 12 May. Release notes for 12 May: "hide drafts from search". The code tested `!item.isPublished`, but the field had been renamed, so it was `undefined`, and every page got `noindex`. Test against the claim: a category without items never got the tag, and kept its clicks. It did.

Fix: correct the condition, make the field required in the type, add a raw-HTML test for one published page, submit the sitemap. Expected: return over weeks as pages are crawled again.

The first theory in the meeting was "the May update".

## A real case, for scale

A marketing agency [described](https://moz.com/blog/accidentally-deindex-your-site) a release that put `noindex` on all of its 8,000 or so pages for about three days in August 2019.

- First suspicion: an algorithm update. The sign against it: rankings had vanished, not slipped.
- Search Console showed at most 249 affected pages. Its report lags and samples, so the source code was the better evidence.
- One week after: a third of search traffic gone, with the fix already live. Traffic was back after six weeks, the last pages after more than eight.
- Pages returned at their old positions. Repeated manual requests did not visibly speed that up.

One site only, but use it to answer "how long": the mistake lasts days, the repair weeks. That is why `migrate` asks for a check minutes after each release.

## Did the improvement work?

- Decide before the change what will be measured, and when.
- Keep a similar group unchanged: 20 category titles changed, 20 not.
- Compare the difference between groups, not before and after only.
- Small sites: with 30 clicks a week, nothing under a halving or doubling can be seen. Say "cannot be measured", and decide by reason.
- Title tests: keep a rewrite for at least a few weeks after it appears in results.

## Not causes, usually

A few 404s in the report, missing `priority`, two H1, a "toxic links" score, a page speed score of 85 instead of 95, no `llms.txt`, a missing meta keywords tag. If one of them appears in a report as the reason for a cliff, ask for the evidence.
