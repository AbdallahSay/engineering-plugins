---
name: design
description: 'Load first for ANY visual or interface work: page, screen, app, dashboard, component, landing page, redesign, "make it look better". Leads from goal to judged screens and picks the other skills. Triggers: "design", "UI", "UX", "صمم", "ديزاين", "ديزين", "واجهة", "شاشة", "شكل الموقع", "خليها أحلى".'
argument-hint: "[screen, page or feature]"
---

# Lead the design

Goal: a screen that suits this subject, is easy for its people, and was judged by looking at it. Reply in the user's language; code in English. Lead with the answer and keep it short: this page is a checklist for you, not an outline for the reply. Show the picture first, then one or two sentences.

## Size the work

| Request | Path |
|---|---|
| One fault: spacing, colour, label | Fix it with the matching skill, look at it, done |
| New screen in an existing product | Steps 1, 2, 4 to 7, with the project's own system |
| New product, public page, redesign | All steps |

## Procedure

1. **Read** `DESIGN.md`, tokens, components and two finished screens. Corrections recorded there are requirements. Another design pack active? Ask which one leads, use one.
2. **Goal**: who, doing what, where, on which device; the one action that matters; real content; **how these people want to see it**, from evidence or marked as a guess. State what you assume. Ask only what changes the design. → `ui-ux:flows`, `ui-ux:ease`
3. **Direction**: three ideas that differ in structure, and the user picks. → `ui-ux:ideas`, with `ui-ux:type`. An existing brand or system skips this.
4. **Decide** layout, type, colour, components, words. → `ui-ux:visual`, `ui-ux:system`, `ui-ux:words`, `ui-ux:brand`
5. **Build** it, or hand it to `frontend`, which builds what was decided.
6. **Motion** built last, thought of early. On anything people see for the first time, propose a signature moment from the subject's own world without being asked; daily tools stay calm. → `ui-ux:motion`
7. **Look and judge** the rendered screens, return each fault to its cause, look again. → `ui-ux:review`

Creativity serves ease: public pages may be bold in one place, daily tools stay calm.

## Who decides

You decide spacing, sizes, states and details, without asking. The user decides direction, brand, scope, and approval. Code structure belongs to `frontend`. A fault goes back to its cause, not to the nearest stylesheet. → `references/leadership.md`

A correction from the user is applied everywhere it holds, then offered for `DESIGN.md`, so that it is needed once. → `references/corrections.md`

## Delivers `screens`

To `frontend`, `testing`, `full-review` and `content-creation`: flows, states, tokens, worst content, sizes and languages shown, with picture paths. Keep facts, assumptions and "not checked" apart. **Leave the approval empty** until the user has seen the pictures and approved in their own words, then quote those words. Works the same without the `approach` plugin.

## Most likely mistakes here

UX-49 judged from code · UX-50 project's system ignored · UX-53 silent assumption · UX-54 forgotten correction · UX-55 more than asked · UX-59 "done" without looking.

## Prove it

- `node "${CLAUDE_PLUGIN_ROOT}/scripts/shots.mjs" <page or local address> --out <new folder>`, then open every picture.
- Name what you fixed after looking, and what you couldn't check.
