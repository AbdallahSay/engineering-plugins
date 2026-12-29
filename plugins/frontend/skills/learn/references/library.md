# Front-end library

Links checked on 2026-12-28. ★ = start here. † = found by search, content not studied. What was really studied, and what it changed here, is in `references/sources.md`.

## Angular

- ★ [Signals](https://angular.dev/guide/signals) · [linkedSignal](https://angular.dev/guide/signals/linked-signal) · [Resource](https://angular.dev/guide/signals/resource) · [httpResource](https://angular.dev/guide/http/http-resource): state and loading today
- [Zoneless](https://angular.dev/guide/zoneless): what refreshes a view, and what does not
- [Signal forms](https://angular.dev/guide/forms/signals/overview) · [compared with reactive forms](https://angular.dev/guide/forms/signals/comparison) · [submitting](https://angular.dev/guide/forms/signals/form-submission)
- [Server rendering](https://angular.dev/guide/ssr) · [Hydration](https://angular.dev/guide/hydration) · [Incremental hydration](https://angular.dev/guide/incremental-hydration) · [@defer](https://angular.dev/guide/templates/defer)
- [Angular Aria](https://angular.dev/guide/aria/overview): keyboard patterns ready-made, unstyled
- [Update guide](https://angular.dev/update-guide) · [Releases and support](https://angular.dev/reference/releases) · [Roadmap](https://angular.dev/roadmap)
- [Error encyclopedia](https://angular.dev/errors): look the NG code up before guessing

## React and Next.js

- ★ [You might not need an effect](https://react.dev/learn/you-might-not-need-an-effect): when to delete an effect
- [Choosing the state structure](https://react.dev/learn/choosing-the-state-structure) · [React Compiler](https://react.dev/learn/react-compiler/introduction) · ['use client'](https://react.dev/reference/rsc/use-client)
- [A complete guide to useEffect](https://overreacted.io/a-complete-guide-to-useeffect/), Dan Abramov: long and older; for the mental model
- [Practical React Query](https://tkdodo.eu/blog/practical-react-query) · [Concurrent optimistic updates](https://tkdodo.eu/blog/concurrent-optimistic-updates-in-react-query), Dominik Dorfmeister
- [Next.js caching](https://nextjs.org/docs/app/getting-started/caching) · [Server and client components](https://nextjs.org/docs/app/getting-started/server-and-client-components) · [Upgrade to 16](https://nextjs.org/docs/app/guides/upgrading/version-16)
- [The perils of rehydration](https://www.joshwcomeau.com/react/the-perils-of-rehydration/), Josh Comeau: one bug, explained step by step

## Vue and Nuxt

- [Reactivity in depth](https://vuejs.org/guide/extras/reactivity-in-depth.html) · [Watchers](https://vuejs.org/guide/essentials/watchers.html) · [SSR](https://vuejs.org/guide/scaling-up/ssr.html)
- [Nuxt data fetching](https://nuxt.com/docs/4.x/getting-started/data-fetching)

## Speed

- ★ [Web Vitals](https://web.dev/articles/vitals) → [Optimise LCP](https://web.dev/articles/optimize-lcp) → [Optimise INP](https://web.dev/articles/optimize-inp) → [Optimise CLS](https://web.dev/articles/optimize-cls)
- [Back/forward cache](https://web.dev/articles/bfcache) · [Fonts](https://web.dev/articles/font-best-practices) · [Rendering on the web](https://web.dev/articles/rendering-on-the-web)
- [redBus case study](https://web.dev/case-studies/redbus-inp): causes, fixes and numbers from a real site
- [Performance inequality gap](https://infrequently.org/2024/01/performance-inequality-gap-2024/), Alex Russell: budgets from real devices
- [How web bloat impacts slow devices](https://danluu.com/slow-device/), Dan Luu: measured on cheap phones
- [Web Almanac 2025: performance](https://almanac.httparchive.org/en/2025/performance): what the web really does
- Book, free online: [High Performance Browser Networking](https://hpbn.co/), Ilya Grigorik: start with the [primer](https://hpbn.co/primer-on-web-performance/)
- [Tasks, microtasks, queues and schedules](https://jakearchibald.com/2015/tasks-microtasks-queues-and-schedules/), Jake Archibald
- [Finding memory leaks with fuite](https://nolanlawson.com/2021/12/17/introducing-fuite-a-tool-for-finding-memory-leaks-in-web-apps/), Nolan Lawson

## Accessibility

- ★ [Learn accessibility](https://web.dev/learn/accessibility): full course
- [APG: read me first](https://www.w3.org/WAI/ARIA/apg/practices/read-me-first/), then the pattern you need: [dialog](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/), [combobox](https://www.w3.org/WAI/ARIA/apg/patterns/combobox/), [listbox](https://www.w3.org/WAI/ARIA/apg/patterns/listbox/)
- [WCAG 2.2](https://www.w3.org/TR/WCAG22/) · [What is new in 2.2](https://www.w3.org/WAI/standards-guidelines/wcag/new-in-22/) · [Form notifications tutorial](https://www.w3.org/WAI/tutorials/forms/notifications/)
- [Inclusive Components](https://inclusive-components.design/), Heydon Pickering: widgets built step by step; start with [notifications](https://inclusive-components.design/notifications/)
- [WebAIM Million](https://webaim.org/projects/million/): the errors found most, every year
- [Accessibility Support](https://a11ysupport.io/): does this ARIA attribute work in that screen reader?

## Arabic and right-to-left

- ★ [RTL Styling 101](https://rtlstyling.com/posts/rtl-styling/), Ahmad Shadeed. In Arabic: [مبادئ التصميم من اليمين إلى اليسار](https://rtlstyling.com/posts/rtl-styling-ar/)
- [Inline bidi markup](https://www.w3.org/International/articles/inline-bidi-markup/) · [Arabic and Persian layout requirements](https://www.w3.org/TR/alreq/), W3C
- [CSS logical properties](https://ishadeed.com/article/css-logical-properties/) · [MDN overview](https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Logical_properties_and_values)
- [Firefox RTL guidelines](https://source.firefox.dev/docs/code-quality/coding-style/rtl_guidelines.html): which icons flip
- [Intl.NumberFormat](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/NumberFormat)

## بالعربي

- [Web Vitals بالعربية](https://web.dev/articles/vitals?hl=ar) · [INP بالعربية](https://web.dev/articles/inp?hl=ar) · [ARIA: poison or antidote بالعربية](https://web.dev/articles/aria-poison-or-antidote?hl=ar)
- [دليل Vue بالعربية](https://ar.vuejs.org/guide/introduction.html) †
- [أكاديمية حسوب: Angular](https://academy.hsoub.com/programming/javascript/angular/) †: راجع إصدار كل مقال قبل ما تطبّق
- [موسوعة حسوب: السمات العامة في HTML](https://wiki.hsoub.com/HTML/Global_Attributes) †

## Videos, known by title and channel only: not studied

English:
- [Jake Archibald on the event loop, JSConf](https://www.youtube.com/watch?v=cCOL7MC4Pl0) †
- [Optimizing INP: a deep dive, Chrome for Developers](https://www.youtube.com/watch?v=cmtfM4emG5k) †
- [Angular Signals](https://www.youtube.com/playlist?list=PLErOmyzRKOCr07Kcnx75Aqh6PWSbIokPB) † and [Angular Signal Forms](https://www.youtube.com/playlist?list=PLErOmyzRKOCrxnTvoPr5d0TburgaOChLf) †, Deborah Kurata

بالعربي:
- [Frontend Performance بالعربي](https://www.youtube.com/playlist?list=PLH_t3aTgqQcAFpAc58kJ4QLIn9y_I9zP1) †, Abdallah Hemdan
- [Angular 21 بالعربي](https://www.youtube.com/playlist?list=PLOvitFwXD95SWJaNLdOSkagEAvCMNuMpr) †, Negm Courses
- [Angular Signals in Arabic](https://www.youtube.com/watch?v=GJMnkIadj3Y) †, Waleed Adel
- [Web Accessibility A11y](https://www.youtube.com/watch?v=3beVGvxt4lg) †, Reda Awwad

A talk that can be read: [What the heck is the event loop anyway](https://2014.jsconf.eu/speakers/philip-roberts-what-the-heck-is-the-event-loop-anyway.html), Philip Roberts, with transcript.
