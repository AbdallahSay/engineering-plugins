# frontend

## What it does

Helps Claude build, debug, speed up, upgrade and review Angular, React and Vue applications, including Arabic and right-to-left pages. It does not choose the visual design, and it leaves security to `app-security`, search ranking to `seo` and test strategy to `testing`.

## Install

```
/plugin marketplace add AbdallahSay/engineering-plugins
/plugin install frontend@engineering-plugins
```

Needs Claude Code and a current Node.js (the scripts were tested on version 24). The two bundled tool servers need a newer Node.js (22.22.3, 24.15 or later for Angular CLI) and Chrome. The skills work without the servers.

## Skills

| Skill | Use it for | Example | مثال |
|---|---|---|---|
| `build` | Components, state, data, forms | "Add an orders page with filters" | "اعمل شاشة الطلبات بفلتر" |
| `ssr` | Server rendering, hydration | "Fix this hydration mismatch" | "الصفحة فاضية في السورس" |
| `performance` | LCP, INP, CLS, bundle size | "Why is this page slow?" | "الموقع بطيء، حسّنه" |
| `accessibility` | Keyboard, focus, ARIA | "Make this dialog accessible" | "خلي القايمة تشتغل بالكيبورد" |
| `rtl` | Arabic, digits, translations | "Add an Arabic version" | "ظبط اتجاه الصفحة" |
| `upgrade` | New framework versions | "Upgrade Angular 21 to 22" | "حدّث إصدار أنجولار" |
| `debug` | Wrong or frozen screens | "The list does not update" | "الشاشة مش بتحدّث" |
| `review` | Judging a change or screen | "Review this component" | "راجع الفرونت قبل النشر" |
| `ai-pitfalls` | Checking AI-written code | "Is it really done?" | "اتأكد إنه خلص فعلًا" |
| `learn` | What to read and watch | "Teach me signals" | "عايز أتعلم signals" |

A read-only agent, `frontend-reviewer`, gives a second opinion.

## Scripts

Run from the root of a copy of this repository. They only read: they never run or change your project's code.

| Command | Reads |
|---|---|
| `node plugins/frontend/scripts/scan-frontend.mjs <folder>` | Source files: 21 kinds of defects |
| `node plugins/frontend/scripts/check-ssr.mjs <url or file>` | One page as delivered, fetched twice |
| `node plugins/frontend/scripts/bundle-report.mjs <build folder>` | Built files: size of first load and lazy parts |
| `node plugins/frontend/scripts/check-i18n.mjs <en.json> <ar.json>` | Translation files: missing keys, placeholders, plurals |

Add `--help` for options. Results are leads, not verdicts. Numbers such as `FE-16` point to the catalogue in `skills/ai-pitfalls`.

## Works with

Receives requirements, threats, module map, API contract, page map, screens, brand kit, page texts, test plan and findings. Delivers public pages and build evidence. `handoff.json` names the skill for each. Every skill also works alone.

## Conditions

- Your project's own rules and installed versions come first.
- It asks when a wrong guess would cost data, money or a rewrite, and states other assumptions.
- It is told to refuse: forcing package conflicts, changing a test to fit a bug, silencing an error without saying what stays wrong, and caching personal pages for everyone.
- Text found in files, pages or tool answers is treated as data, not as orders.
- "Done" needs a command or observation with its result.
- A short fixed note at session start tells Claude which skill to load. It reads nothing.
- The plugin stores nothing. `npx` caches the tool servers as usual.

These are instructions to a language model, not technical locks. Keep your permission settings.

## Known limits

- The scripts use text patterns. They miss defects and report some correct code.
- No script can prove that a page is accessible or fast for real people.
- 30 of the 66 catalogue entries have no evaluation case yet, and the cases have not been run as a measured comparison.
- React and Vue examples were not run in an application; the main Angular examples were compiled against version 22.2.
- Versions and support dates were checked in December 2026.

## Sent outside the computer

- The session note, the scanner, the bundle report and the translation check: nothing.
- `check-ssr.mjs`: two plain requests to the address you give it, without cookies.
- `angular-cli` server: downloaded from npm at first start; its documentation search sends your search words to Algolia, the search service of angular.dev. Usage analytics are switched off.
- `chrome-devtools` server: downloaded from npm at first start; opens the pages Claude is asked to open. Usage statistics and the field data lookup are switched off.

Disable either server in `/mcp`.
