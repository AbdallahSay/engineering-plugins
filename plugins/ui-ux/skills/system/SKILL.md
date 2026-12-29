---
name: system
description: 'Load when deciding tokens, component variants and states, a design system, theming or dark mode, or when screens of one product do not match each other. Triggers: "design system", "tokens", "components", "variants", "dark mode", "consistency", "توكنز", "نظام تصميم", "الكومبوننتس", "الوضع الليلي", "الشاشات مش شبه بعض".'
argument-hint: "[product or component]"
---

# Design system

Goal: one decision made once, so that the tenth screen matches the first. Reply in the user's language; code in English. Lead with the answer and keep it short: this page is a checklist for you, not an outline for the reply.

## Procedure

1. **Inventory**: what the project really uses, from code and from rendered screens. Count near-duplicates of colours, sizes, radii and buttons.
2. Use the component library that is already installed. Look up its current documentation before naming a component, prop or variant.
3. Decide only the tokens that finished screens need: three layers at most. → `references/tokens.md`
4. For each component write its job, its variants, all its states and its longest content. → `references/components.md`
5. Merge duplicates one kind at a time, with pictures before and after. Changing everything in one go hides mistakes.
6. Record decisions in `DESIGN.md`, in words a developer can apply without asking.

`frontend` writes and structures the code. You decide values, names and states.

## Rules worth defending

- Name by job, not by look: `text-quiet`, not `grey-500`.
- Two components that differ only in size are one component.
- One component has one look in the whole product. An exception is written down or removed.
- Dark theme is designed: lighter surfaces come forward, colours are chosen again, contrast is measured again.
- A token used once is a value. A value used five times is a token.
- No system for a page that will live alone for a month.

## Quick answers

| Question | Answer |
|---|---|
| How many text sizes? | Three to five on a tool, up to seven with public pages |
| How many greys? | As many as have a job, usually five to eight |
| One radius? | One for controls, one for containers; inner is outer minus the padding |
| New variant? | Only if a finished screen needs it and no variant can do it |

## Most likely mistakes here

UX-07 too many values · UX-09 dark theme by inverting · UX-29 missing states · UX-50 project's system ignored · UX-51 invented prop or token.

## Prove it

- `node "${CLAUDE_PLUGIN_ROOT}/scripts/scan-ui.mjs" <source folder> --only UX-07,UX-17` before and after.
- `node "${CLAUDE_PLUGIN_ROOT}/scripts/contrast.mjs" <tokens.css or tokens.json>`
- One page with every component in every state, photographed in both themes and both directions, then looked at.
