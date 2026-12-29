---
name: visual
description: 'Load when deciding or fixing layout, spacing, hierarchy, colour, icons, images, cards, tables or dashboards, or when a screen looks messy, flat or generic. Triggers: "layout", "spacing", "colors", "dashboard", "table", "hierarchy", "looks off", "ألوان", "مسافات", "ترتيب الصفحة", "داشبورد", "جدول", "شكلها مش مظبوط".'
argument-hint: "[screen or picture]"
---

# Layout, colour, image

Goal: the eye lands on the right thing first, and nothing on the screen is there for show. Reply in the user's language; code in English. Lead with the answer and keep it short: this page is a checklist for you, not an outline for the reply. Show the picture first, then one or two sentences.

## Procedure

1. Read the project's tokens, components and finished screens. Use them. A new value needs a reason.
2. Rank what is on the screen: one first, two or three second, the rest quiet. If you can't rank it, the problem is in the flow.
3. **Delete** before arranging: repeated headings, boxes inside boxes, text that repeats the label, icons that say nothing.
4. **Layout**: group by space, align to few edges, one width for the page. → `references/layout.md`
5. **Colour**: neutrals first, one colour for action, others only with a meaning. Measure contrast in both themes. → `references/colour.md`
6. **Images and icons**: real and permitted, or none. → `references/imagery-icons.md`
7. **Tools and lists**: dense, calm, comparable. → `references/tools-and-lists.md`
8. Look at the render, small, then blurred by squinting. What stands out must be what matters.

## Quick answers

| It looks | Usual cause |
|---|---|
| Messy | Too many edges, sizes or gaps, not too little decoration |
| Flat | Everything the same size and weight |
| Generic | Equal cards in a row, an icon on each, one gradient |
| Cramped | Space inside a group equal to space between groups |
| Heavy | Borders doing the work of space |
| Unfinished | Real content was never put in |

Plain is not the goal either. A public page about food, places or clothes needs large true pictures or a strong idea. → `ui-ux:ideas`

## Most likely mistakes here

UX-01 default look · UX-05 decoration · UX-06 no hierarchy · UX-07 too many values · UX-08 contrast · UX-09 dark theme forgotten · UX-10 uneven edges.

## Prove it

- `node "${CLAUDE_PLUGIN_ROOT}/scripts/contrast.mjs" "#5f6b67" "#ffffff"`
- `node "${CLAUDE_PLUGIN_ROOT}/scripts/scan-ui.mjs" <source folder>`: leads, not verdicts.
- `node "${CLAUDE_PLUGIN_ROOT}/scripts/shots.mjs" <page> --out <new folder>`, light and dark, then open them.
