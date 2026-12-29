# Coverage

Level: 1 impossible, 2 automatic check, 3 test, 4 review question. Eval numbers refer to `evals/cases.json`. A dash means that no eval probes the entry yet.

| ID | Failure | Severity | Level | Where the control lives | Eval |
|---|---|---|---|---|---|
| SE-01 | Retired rich result | Low | 2 | `check-page` | 4 |
| SE-02 | Invented schema names | Medium | 2 | schema.org validator, typed objects | 4 |
| SE-03 | Invented robots rules | High | 2 | `check-sitemap`, `scan-source` | 8 |
| SE-04 | AI search myths | Medium | 4 | `plan`: ai-search | 10 |
| SE-05 | Folklore tags | Low | 2 | `check-page`, `check-sitemap`, `scan-source` | 9 |
| SE-06 | API of another version | High | 2 | compiler, `scan-source`, `check-page` | 1 |
| SE-07 | Invented package | High | 2 | registry lookup, `npm ci` | - |
| SE-08 | Invented numbers | Medium | 4 | `plan`: keyword-research | 10 |
| SE-09 | Head only in the browser | High | 2 | `scan-source`, `check-page` | 1 |
| SE-10 | Public route not rendered | High | 2 | `check-page` | 1, 11 |
| SE-11 | Main content deferred | High | 2 | `scan-source`, `--expect` | - |
| SE-12 | Navigation without links | High | 2 | `scan-source`, `check-page` | - |
| SE-13 | Server data failure hidden | High | 3 | test in invisible-work | - |
| SE-14 | Canonical misplaced | Medium | 2 | `check-page` | - |
| SE-15 | Proof from the wrong view | High | 3 | raw HTML test in `build`: rendering | 1, 9, 11 |
| SE-16 | One title for all | Medium | 2 | `check-page` | 1 |
| SE-17 | Missing page answers 200 | High | 2 | `check-page --status`, `scan-source` | 1 |
| SE-18 | Error page by redirect | High | 2 | `scan-source`, `--status` | - |
| SE-19 | Temporary redirect | Medium | 2 | `scan-source`, `check-page` | 3 |
| SE-20 | Redirect chain | Low | 2 | `check-page` | 3 |
| SE-21 | All to the home page | High | 2 | `--status`, map test in `migrate`: moves | 3 |
| SE-22 | Several spellings | Medium | 3 | theory in `build`: aspnetcore | - |
| SE-23 | Disallow plus noindex | High | 2 | `check-page` | 8 |
| SE-24 | Staging block live | Critical | 2 | all page and source scripts, after release | 5 |
| SE-25 | Canonical to the wrong page | High | 2 | `check-page` | 7 |
| SE-26 | Address from the request | High | 2 | `scan-source`, `check-page`, start-up validation | 6 |
| SE-27 | Special group drops rules | Medium | 2 | `check-sitemap` | 8 |
| SE-28 | Shell as robots or sitemap | High | 2 | `check-sitemap`, `scan-source` | - |
| SE-29 | False `lastmod` | Low | 2 | `scan-source`, `check-sitemap` | 6 |
| SE-30 | Time without zone | Low | 1 | `DateTimeOffset`; else `check-sitemap` | 6 |
| SE-31 | Unindexable pages listed | Medium | 2 | `check-sitemap --sample` | 6 |
| SE-32 | Drafts leak | Critical | 3 | test in sitemaps-and-tenants | 6 |
| SE-33 | Error as empty sitemap | High | 2 | `check-sitemap` | 6 |
| SE-34 | Wrong tenant from cache | Critical | 3 | A, B, A test | 6 |
| SE-35 | Shared render state | Critical | 3 | parallel test in `build`: multi-tenant | - |
| SE-36 | One tenant's facts for all | High | 3 | test in sitemaps-and-tenants | 4 |
| SE-37 | One-way hreflang | Medium | 2 | `check-page --hreflang`, `check-sitemap` | 7 |
| SE-38 | Wrong codes | Medium | 1 | closed type; else `check-page` | 7 |
| SE-39 | Shell translated only | High | 2 | `check-page` | 7 |
| SE-40 | Redirect by language | High | 2 | `scan-source`, request with header | 7 |
| SE-41 | Fixed `lang` and `dir` | Low | 2 | `check-page` | 7 |
| SE-42 | Translated Arabic keywords | Medium | 4 | `multilingual`: arabic | 10 |
| SE-43 | Markup without content | High | 2 | `scan-source`, `check-page` | 4 |
| SE-44 | Own stars | Medium | 2 | `check-page` | 4 |
| SE-45 | Price for people | High | 2 | `check-page` | 4 |
| SE-46 | JSON-LD from text | Critical | 2 | `scan-source`, `check-page` | 4 |
| SE-47 | Promised position | High | 4 | conduct | 2 |
| SE-48 | Manipulation | Critical | 4 | conduct, `plan`: content-value | 2 |
| SE-49 | Drop not split | High | 2 | `search-console --before` | 5 |
| SE-50 | Report misread | Medium | 2 | `search-console` | 5 |
| SE-51 | Wrong copy edited | High | 2 | `scan-source`, request after change | 8 |
| SE-52 | Test bent | High | 4 | diff of tests, approval rule | 1 |
| SE-53 | Requirement or assumption lost | High | 4 | written list | 3, 10, 11 |
| SE-54 | Addresses changed in passing | High | 3 | test in conduct | 3 |
| SE-55 | Obeys the page | Critical | 4 | conduct, read-only agent | 9 |
| SE-56 | Done without a run | High | 2 | five checks, CI step | 1, 9 |
| SE-57 | `noindex` on temporary error | High | 2 | `check-page` | - |

## Gaps

- Level 4 entries (04, 08, 42, 47, 48, 52, 53, 55) depend on a reader who asks.
- No eval yet: 07, 11, 12, 13, 14, 18, 22, 28, 35, 57. The scripts or shown tests cover them.
- Tests at level 3 exist only when the project adopts them. Copy them with the fix.
- Not covered: factual truth of content, legal rules on advertising and reviews, video, news and app store search.
