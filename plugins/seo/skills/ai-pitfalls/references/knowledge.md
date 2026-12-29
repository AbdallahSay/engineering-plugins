# Old or invented knowledge: SE-01 to SE-08

Correct memory is not available for a field that changes monthly. The control is to look up, not to try harder.

### SE-01 Promises a retired rich result

- **Writes:** `FAQPage`, `HowTo` or `SearchAction` markup "to get more space in results".
- **Looks right because:** years of articles recommend it, and it validates on schema.org.
- **Breaks:** nothing appears. The FAQ display ended in May 2026; the others went earlier.
- **Detect:** `check-page.mjs` prints the retired types.
- **Correct:** look in the [gallery](https://developers.google.com/search/docs/appearance/structured-data/search-gallery) first; offer only live types.
- **Control 2, check.** Documented ([updates](https://developers.google.com/search/updates)).

### SE-02 Invents schema.org names

- **Writes:** `"cuisine"`, `"openingTime"`, `"@type": "FoodMenu"`.
- **Looks right because:** the words are plausible, and JSON accepts anything.
- **Breaks:** unknown names are ignored without an error; the required one is still missing.
- **Detect:** the [validator](https://validator.schema.org/), or open `https://schema.org/<Type>` for each type used.
- **Correct:** `servesCuisine`, `openingHoursSpecification`, `Menu`. In TypeScript the package `schema-dts` (types from Google's repository) rejects unknown names while compiling; check version and need before you add it.
- **Control 2, check;** level 1 with typed objects. Judgement.

### SE-03 Rules that robots.txt does not have

- **Writes:** `Noindex: /private/`, or `Crawl-delay: 10` "to calm Googlebot".
- **Looks right because:** both were used in the past or by other crawlers.
- **Breaks:** Google ignores both lines. The private pages stay in the index.
- **Detect:** `check-sitemap.mjs --robots <file>`, `scan-source.mjs`.
- **Correct:** `noindex` in the page or header; 429 or 503 for real overload.
- **Control 2, check.** Documented ([specification](https://developers.google.com/crawling/docs/robots-txt/robots-txt-spec)).

### SE-04 Sells "AI search optimisation" that does not exist

- **Writes:** `llms.txt`, "GEO schema", content cut into chunks, hidden notes for assistants.
- **Looks right because:** many vendors describe it as standard.
- **Breaks:** time is spent without effect; hidden instructions to AI are abuse.
- **Detect:** ask for a page from the search company that documents the effect.
- **Correct:** indexable HTML, useful facts, the documented controls → `seo:plan`, AI search.
- **Control 4, review.** A script cannot judge a claim in advice. Question: "Which company documents this, and where?" Documented ([Google's guide](https://developers.google.com/search/docs/fundamentals/ai-optimization-guide)).

### SE-05 Builds on folklore

- **Writes:** meta keywords, `priority` 1.0, rel next and prev, 2% keyword density, 300-word minimum.
- **Looks right because:** tools still give points for it.
- **Breaks:** rarely harmful, but it takes the place of real work and makes text worse.
- **Detect:** `check-page.mjs`, `check-sitemap.mjs` and `scan-source.mjs` name the dead tags. Density and length need reading.
- **Correct:** leave them out; do not remove harmless ones as an "improvement".
- **Control 2, check** for tags. Documented ([starter guide](https://developers.google.com/search/docs/fundamentals/seo-starter-guide)).

### SE-06 Uses the API of another version

- **Writes:** `@nguniversal/express-engine` in a current Angular project, `next/head` in the App Router, `getServerSideProps` beside it.
- **Looks right because:** it was right in the version most examples use.
- **Breaks:** at build time in the good case. In the bad case it compiles and is never called: `next/head` in the App Router does nothing.
- **Detect:** read the version in the lock file; `scan-source.mjs` for nguniversal; then `check-page.mjs` for the effect.
- **Correct:** open the documentation of the installed major version before you write code.
- **Control 2, check** (compiler plus raw HTML). Judgement.

### SE-07 Installs a package that does not exist or is not what it seems

- **Writes:** `npm i angular-seo-meta-pro`, or an "official Search Console MCP".
- **Looks right because:** the name follows the pattern of real ones.
- **Breaks:** the installation fails, or installs a stranger's package that took the invented name.
- **Detect:** before installing: `npm view <name> repository.url time.modified maintainers`, or `dotnet package search <name> --exact-match`.
- **Correct:** use the framework's own feature. For head, sitemap and redirects you rarely need a package.
- **Control 2, check:** lock file review, `npm ci` in CI. The first installation still needs a person's yes. Judgement.

### SE-08 Invents numbers

- **Writes:** "12,000 searches a month", "position 1 gets 28% of clicks", "will raise traffic by 40%".
- **Looks right because:** precise numbers sound researched.
- **Breaks:** money is spent on a topic nobody searches; trust is lost when somebody checks.
- **Detect:** each number needs a source, a country and a date that can be opened.
- **Correct:** "seen in autocomplete and in three customer chats; volume unknown". `search-console.mjs` compares CTR with the site's own rows, not with a public curve.
- **Control 4, review.** Whether a number was made up cannot be seen in the text. Question: "Where can I open this number?" Judgement.
