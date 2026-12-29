---
name: accessibility
description: 'Load before building or fixing keyboard use, focus, dialogs, menus, tabs, comboboxes, labels, ARIA or announcements in code. Triggers: "accessible", "a11y", "WCAG", "screen reader", "focus trap", "modal", "dropdown", "aria", "كيبورد", "قارئ الشاشة", "إمكانية الوصول".'
argument-hint: "[component or page]"
---

# Accessibility in code

Goal: every task can be done with a keyboard, with a screen reader and at 200% zoom. Reply in the user's language; code in English. Lead with the answer and keep it short: this page is a checklist for you, not an outline for the reply. For colour and layout decisions use a design skill.

## Choose the element before the ARIA

| Need | Use |
|---|---|
| Do something | `<button type="button">` |
| Go somewhere | `<a href>` |
| Pick one of a few | radio buttons, or `<select>` |
| Pick from many with typing | combobox from a tested library |
| Block the page for an answer | `<dialog>` with `showModal()` |
| Show and hide a section | `<details>`, or a button with `aria-expanded` |
| Site navigation that opens | button plus list of links, not `role="menu"` |
| Actions menu | menu from a tested library |

No role without its keys. If the project has a component for it, use that one.

## Then

1. Name: visible text or label; the visible words are part of the name.
2. Focus: visible, in DOM order, moved on purpose after opening, closing, deleting and navigating.
3. Errors: in text, next to the field, linked with `aria-describedby`, plus `aria-invalid`.
4. Changes elsewhere on the page: a status region that already exists.
5. Motion: respect `prefers-reduced-motion`.
6. Targets at least 24×24 CSS px or spaced; content usable at 320 px width; zoom allowed; dragging has a click alternative.
7. Fix **one kind of finding at a time**, from a tool's or tester's concrete result, then run the functional tests again. In a 2026 study of AI-built sites a broad "make it accessible" instruction raised the accessibility score and broke features.

## Most likely mistakes here

FE-41 clickable div · FE-42 no name · FE-43 lost focus ring · FE-44 home-made dialog · FE-45 role without keys · FE-46 silent change.

## Go deeper

- Dialog, menu, tabs, combobox, tooltip, toast: keys and focus → `references/widgets.md`
- Labels, errors, live regions, route changes → `references/forms-and-live.md`
- Automatic, keyboard and screen reader tests → `references/testing.md`

Read the project's component library, its version and conventions first; look up its current documentation when it is newer than you know.

## Prove it

- `node "${CLAUDE_PLUGIN_ROOT}/scripts/scan-frontend.mjs" <paths>`: read every lead.
- axe in the browser test, in each state: closed, open, with errors.
- Keyboard only: reach, use, leave; focus always visible, and back where it started.
- Accessibility tree: name, role and state of each control.
- One pass with a screen reader for a new kind of widget, or say that it was not done.

If axe reports something, fix the element before adding ARIA. Automatic checks find only part of the problems, so never write "WCAG compliant" from them; write what was tested.
