# What was studied, and what it changed

Studied in December 2026. How:
**Q** = an AI reading tool answered specific questions about the page; it was not read word for word. **T** = the text itself was read, at least in part. **S** = summary or abstract only.

No video was watched, and nothing here is claimed from one. Pages known only by title are marked † in the library.

## Post-mortems and measured studies

| Source | How | What it changed |
|---|---|---|
| [Cloudflare outage of 12 September 2025](https://blog.cloudflare.com/deep-dive-into-cloudflares-sept-12-dashboard-and-api-outage/) | Q | New entry FE-66, request loop; random part in retry pauses in `build` |
| [Can vibe coding produce accessible websites](https://arxiv.org/html/2611.29822v1), 2026 | Q, first 100,000 characters | `accessibility` step 7: one kind of finding at a time, then functional tests. A broad accessibility skill lowered functional correctness from 97 to 78 of 100, a narrow contrast one only to 94 |
| [Human or LLM? Accessible code generation](https://arxiv.org/abs/2503.15885), 2025 | T, search in the PDF's text | Same step: feedback from a tool beats general prompting; ARIA is where models stay weak (FE-45) |
| [Package hallucinations](https://arxiv.org/abs/2406.10279), USENIX Security 2025 | S | The numbers and the package check in FE-01 |
| [UI-based flaky tests](https://arxiv.org/abs/2103.02669), 2021 | T, search in the PDF's text | Flaky tests in `debug`: 45% asynchronous waiting |
| [WebAIM Million](https://webaim.org/projects/million/), 2026 | Q | Confirmed the scanner's choice of names, labels and `alt`; the remark on ARIA in FE-45 |
| [Web Almanac: performance](https://almanac.httparchive.org/en/2025/performance), 2025 | Q | "One page in six" in FE-36 |
| [How web bloat impacts slow devices](https://danluu.com/slow-device/) | Q | Warning about CPU throttling in `loading.md` |
| [redBus and INP](https://web.dev/case-studies/redbus-inp) | Q | Local input state and smaller batches in `interaction.md` |
| [fuite: memory leaks](https://nolanlawson.com/2021/12/17/introducing-fuite-a-tool-for-finding-memory-leaks-in-web-apps/), 2021 | Q | Supports repeating an action and comparing, in `interaction.md` |

## Standards

| Source | How | What it changed |
|---|---|---|
| [WCAG 2.2](https://www.w3.org/TR/WCAG22/) and [what is new](https://www.w3.org/WAI/standards-guidelines/wcag/new-in-22/) | Q | Target size, covered focus, dragging, sign-in rules in `accessibility` |
| APG: [read me first](https://www.w3.org/WAI/ARIA/apg/practices/read-me-first/), [dialog](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/), [combobox](https://www.w3.org/WAI/ARIA/apg/patterns/combobox/) | Q | "No role without its keys"; focus table in `widgets.md` |
| [Form notifications](https://www.w3.org/WAI/tutorials/forms/notifications/) | Q | Error count in the title |
| [Inline bidi markup](https://www.w3.org/International/articles/inline-bidi-markup/) | Q | The isolation rules in `text-bidi.md` |
| [Arabic layout requirements](https://www.w3.org/TR/alreq/) | Q, first 100,000 characters | FE-49; single letters in `css.md` |

## Practitioners and books

| Source | How | What it changed |
|---|---|---|
| [مبادئ التصميم من اليمين إلى اليسار](https://rtlstyling.com/posts/rtl-styling-ar/), Ahmad Shadeed, in Arabic | T, about half | Transparency on Arabic text, `min-width` for short words |
| [RTL Styling 101](https://rtlstyling.com/posts/rtl-styling/) | Q | Icons; inputs that stay left-to-right |
| [The perils of rehydration](https://www.joshwcomeau.com/react/the-perils-of-rehydration/), Josh Comeau | Q | "Render the same first, change after hydration" |
| [Concurrent optimistic updates](https://tkdodo.eu/blog/concurrent-optimistic-updates-in-react-query), Dominik Dorfmeister | Q | Refetch only after the **last** pending write (FE-18) |
| [Notifications](https://inclusive-components.design/notifications/), Heydon Pickering | Q | Region exists before its text; toast rule |
| [What the heck is the event loop](https://2014.jsconf.eu/speakers/philip-roberts-what-the-heck-is-the-event-loop-anyway.html), Philip Roberts, 2014 | Q, on the published transcript | "Paint first, then work" |
| [Performance inequality gap 2024](https://infrequently.org/2024/01/performance-inequality-gap-2024/), Alex Russell | Q | No universal kB limit in `bundles.md` |
| [HPBN: primer](https://hpbn.co/primer-on-web-performance/), Ilya Grigorik, 2013 | Q, one chapter | FE-14: staircases cost round trips |

## Official documentation

| Source | How | What it changed |
|---|---|---|
| Angular: [SSR](https://angular.dev/guide/ssr), [hydration](https://angular.dev/guide/hydration), [resource](https://angular.dev/guide/signals/resource), [zoneless](https://angular.dev/guide/zoneless), [form submission](https://angular.dev/guide/forms/signals/form-submission), [security](https://angular.dev/best-practices/security), [releases](https://angular.dev/reference/releases) | Q; installed 22.2 typings T | FE-03, 04, 06, 08, 22, 35 |
| React: [effects](https://react.dev/learn/you-might-not-need-an-effect), [hydrateRoot](https://react.dev/reference/react-dom/client/hydrateRoot), [19 upgrade](https://react.dev/blog/2024/04/25/react-19-upgrade-guide) | Q | FE-13, FE-58, `react-next.md` |
| Next.js: [caching](https://nextjs.org/docs/app/getting-started/caching), [notFound](https://nextjs.org/docs/app/api-reference/functions/not-found), [version 16](https://nextjs.org/docs/app/guides/upgrading/version-16) | T, T, Q | Two caching models; status 200 after streaming starts |
| Vue: [SSR](https://vuejs.org/guide/scaling-up/ssr.html), [watchers](https://vuejs.org/guide/essentials/watchers.html); [Nuxt data fetching](https://nuxt.com/docs/4.x/getting-started/data-fetching) | Q | FE-29, FE-31, `vue.md` |
| web.dev: [LCP](https://web.dev/articles/optimize-lcp), [INP](https://web.dev/articles/optimize-inp), [CLS](https://web.dev/articles/optimize-cls), [bfcache](https://web.dev/articles/bfcache), [fonts](https://web.dev/articles/font-best-practices) | Q | Thresholds and tables in `performance` |

## Where sources disagree

| Question | Positions | What decides |
|---|---|---|
| Does AI write accessible code? | 2025 study: generated files beat the human ones in its projects. 2026 study: none of 90 generated sites was free of errors | Scope: single files in an existing project, or a whole site. Neither supports a claim without a test |
| May a notification close by itself? | Pickering: yes, without a close button. Common practice elsewhere: keep errors | Whether missing it costs anything |
| Network or processor? | Grigorik 2013: round trips. Luu: processor on cheap phones | The trace: gaps between requests, or long tasks |
| `dir="auto"` everywhere? | Convenient; the HTML standard, as Shadeed notes, keeps it for text of unknown direction | Known language: set it. Text from users: `auto` |

## Tested here

Arabic digits, plurals, calendars, number parsing and the search key: run in Node.js 24. Start-up and options of both tool servers. The main Angular examples: compiled against 22.2 in strict mode. The React and Vue examples were not run.
