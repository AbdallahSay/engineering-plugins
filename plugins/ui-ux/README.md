# ui-ux

## What it does

Leads visual work from goal to judged screens: steps and structure, ideas, layout, type (Arabic in depth), colour, components, words on controls, motion, brand basics, and a scored critique from rendered pictures. `frontend` builds what was decided and brings it back to be judged. It does not write application code (`frontend`), page text or posts (`content-creation`), campaigns (`marketing`) or search work (`seo`).

**It replaces `ui-ux-pack`. Don't keep both active: two design flows give two answers.**

## Install

```
/plugin marketplace add AbdallahSay/engineering-plugins
/plugin install ui-ux@engineering-plugins
```

Needs Claude Code, Node 20 or later, and Chrome, Edge or Chromium for pictures. No package, account or paid tool.

## Skills

| Skill | Use it when | English | Arabic |
|---|---|---|---|
| `design` | Any visual work, start here | "Design the orders screen" | "صمم شاشة الطلبات" |
| `ideas` | No direction, or it looks generic | "Give me three directions" | "عايز حاجة مختلفة" |
| `flows` | Steps, forms, navigation, states | "People get lost in sign-up" | "الناس بتتوه" |
| `ease` | It must be simpler | "Too many clicks" | "بسّطها" |
| `visual` | Layout, colour, images, tables | "The dashboard is messy" | "شكلها مش مظبوط" |
| `type` | Choosing or repairing fonts | "Which Arabic font?" | "أنهي خط؟" |
| `system` | Tokens, components, dark theme | "Screens don't match" | "الشاشات مش شبه بعض" |
| `brand` | Colours, fonts and voice in one page | "Make a brand kit" | "اعمل هوية بسيطة" |
| `words` | Buttons, errors, empty states | "Fix this error message" | "الكلام مترجم" |
| `motion` | Animation and gestures | "The menu feels slow" | "الحركة تقيلة" |
| `review` | Judging a screen | "Is this good?" | "راجع التصميم" |
| `ai-pitfalls` | Before calling it done | "Does it look AI-made?" | "شكله AI؟" |
| `learn` | Sources and practice | "Where is this rule from?" | "اتعلم UI UX منين؟" |

The agent `design-critic` scores pictures without knowing the author's opinion, and changes nothing. `assets/motion-recipes.html` holds tested motion patterns.

## Scripts

Run them from this folder:

```
node scripts/contrast.mjs "#5f6b67" "#ffffff"
node scripts/scan-ui.mjs assets
node scripts/shots.mjs assets/motion-recipes.html --out shots-still --sizes phone --themes light
node scripts/shots.mjs assets/motion-recipes.html --out shots-moving --sizes phone --themes light --click "#menu-btn" --at 0,60,120,200
node scripts/type-specimen.mjs "Segoe UI" "Tahoma" --out specimen --sizes phone
node --test tests/scripts.test.mjs
```

They measure contrast, find habits in source, photograph pages and moments of motion, and set your words in several fonts. Exit code 1 means leads to look at, not failure. The picture scripts write only into a new folder that you name.

## Works with

- **Receives:** `requirements` (system-design), `page-map` (seo), `findings` (full-review), `customer-signals` (customer-success), `audience-insight` (marketing), `page-copy` (content-creation).
- **Delivers:** `screens` to frontend, testing, full-review and content-creation; `brand-kit` to frontend, marketing, content-creation and social.

Buttons, labels and errors are written here; page text comes from `content-creation`. Without the others it asks you.

**Stands on** the MIT work of [Emil Kowalski](https://github.com/emilkowalski/skills), [Grant Evans](https://github.com/gwevans/skills), [Jernej Kavka](https://github.com/jernejk/jkstack) and [Next Level Builder](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill), rewritten and extended. Credits and licences: [NOTICE.md](NOTICE.md).

## Conditions

- You approve the screens, in your own words, after seeing pictures. It never fills that in.
- Your project's design system wins. Your corrections go into `DESIGN.md` only if you agree.
- It refuses invented reviews and numbers, deceptive choices, copied designs, and fonts or photos without rights.

## Known limits

- Scores are judgement, not user research. It can't say what people feel.
- The scanner finds usual forms. A clean result doesn't mean a good design.
- Pictures come from one Chromium browser. Safari, Firefox, real phones and pages behind a sign-in need you.
- Arabic needs a native reader. Font facts are from December 2026.
- The eval cases were written, not run.

## Sent outside the computer

By the session note, `contrast` and `scan-ui`: nothing. The picture scripts block the network for local files, unless you add `--allow-network`; then the page loads what it asks for, and the hosts are listed. An address you name is opened. No MCP server is bundled. Claude may open public pages for research.
