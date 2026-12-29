---
name: performance
description: 'Load before making pages or interactions faster, or judging speed, bundle size or Core Web Vitals. Triggers: "slow page", "LCP", "INP", "CLS", "bundle size", "lazy load", "Lighthouse score", "too many re-renders", "الموقع بطيء", "الصفحة بتهنج", "حسّن السرعة".'
argument-hint: "[page, interaction or metric]"
---

# Front-end performance

Goal: the one change that moves the number people feel. Reply in the user's language; code in English. Lead with the answer and keep it short: this page is a checklist for you, not an outline for the reply.

## Procedure

1. **What is slow, for whom?** Loading, an interaction, or jumping content. Prefer field data (75th percentile, mobile apart from desktop).

| Metric | Good | Poor |
|---|---|---|
| LCP | ≤ 2.5 s | > 4 s |
| INP | ≤ 200 ms | > 500 ms |
| CLS | ≤ 0.1 | > 0.25 |

2. **Measure** the production build, throttled as a phone, five runs, median. Write it down.
3. **Find the part** that takes the time before choosing a fix:

| Symptom | Look first at |
|---|---|
| High TTFB | Server, cache, redirects: not a front-end fix |
| TTFB fine, LCP late | Discovery and size of the main image, fonts, render-blocking files |
| Click feels dead | Long task in the handler, or too much DOM to paint |
| Page jumps | Images without size, late banners, fonts |
| Slow only the first time | JavaScript size |

4. **Change one thing**, measure the same way, keep it only if it helped.
5. **Fix it in place**: a size limit in CI and field monitoring.

## Most likely mistakes here

FE-38 optimising without a number · FE-65 development build measured · FE-36 main image lazy · FE-37 no reserved space · FE-39 bundle growth · FE-40 blocked click.

## Go deeper

- LCP, CLS, images, fonts → `references/loading.md`
- INP, long tasks, rendering, memory → `references/interaction.md`
- Bundles and splitting → `references/bundles.md`

Read the project's build configuration and framework version first. Memoisation is often automatic now (React Compiler, Angular signals); check before adding it, and look up current documentation when the version is newer than you know.

## Prove it

- `node "${CLAUDE_PLUGIN_ROOT}/scripts/bundle-report.mjs" <dist folder>` before and after. Initial files are what the first visit pays.
- Before and after, same page, device setting and network, with the number of runs.
- With the `chrome-devtools` server: a trace of the load or of the interaction. Without it: the Performance panel or Lighthouse from the command line.
- Look at the page: nothing missing, nothing jumping.

If the number did not move, revert. Don't promise a field improvement: field data covers 28 days in Chrome's report, so say when it can be read.
