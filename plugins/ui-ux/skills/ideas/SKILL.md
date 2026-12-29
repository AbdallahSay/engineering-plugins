---
name: ideas
description: 'Load when a page, app or brand needs a direction, looks generic or "like AI", or the user wants options, inspiration or something creative. Three directions that differ in structure, each with one memorable idea and its cost. Triggers: "ideas", "directions", "inspiration", "creative", "أفكار", "اتجاهات", "شكلها AI", "عايز حاجة مختلفة".'
argument-hint: "[subject, audience, what exists]"
---

# Find a direction

Goal: three honest choices that could belong only to this subject. Reply in the user's language; code in English. Lead with the answer and keep it short: this page is a checklist for you, not an outline for the reply. Show the three pictures first, one or two sentences each.

## Procedure

1. Read what fixes the answer already: brand, `DESIGN.md`, a system in use. If the look is settled, skip this skill.
2. **Collect the subject's world**: objects, materials, papers, hours, words, what its people look at. Twenty concrete nouns.
3. **Name the default**: write down the page anyone would get from this brief, then don't make it. → `references/default-looks.md`
4. **Study** three to five real references for composition. Note what they do; copy no artwork, text or layout whole. → `references/research.md`
5. **Make three directions** that differ in structure: what comes first, how things are ordered, what the person does. Colour alone is not a direction. → `references/directions.md`
6. For each: one memorable idea, how it would move in one sentence (`ui-ux:motion`, signature moment), a font choice with a reason (`ui-ux:type`), what it costs to build and keep true, where it would fail.
7. **Render** all three with the same real content and the same size. → `references/prototype.md`
8. **Recommend one** and say why. The user chooses. Push that one further, don't blend. If nobody is there to choose, say that you chose.

## What it receives

`audience-insight` from `marketing`: who uses and decides, their words, what they do now, **how they want to see it**, what makes them stop, sources and dates. First test that field: did real users say or do it, with a source and date, or is it our guess? Evidence sets what each direction shows first. A guess is written as a guess in all three, and becomes the first thing to test. Without the handover, ask the user what customers ask for and which pictures they stop at, or state your guess. Don't draw before this is answered.

## The test for an idea

- Swap in another company's name. Does it still fit? Then it is decoration.
- Can you say it in one sentence without naming a colour or an effect?
- Does it help the person decide or act faster? If it slows them, move it to a place where nobody is in a hurry.
- Does it survive the longest name, no photos, and a 320 px screen?

Daily tools rarely need an idea. They need order, so use `ui-ux:visual`.

## Most likely mistakes here

UX-01 and UX-02 default looks · UX-03 three colours of one page · UX-11 copied reference · UX-28 invented design law · UX-32 clever over familiar.

## Prove it

- `node "${CLAUDE_PLUGIN_ROOT}/scripts/shots.mjs" a.html b.html c.html --out <new folder> --sizes phone,laptop`, then open all of them.
- Cover the names. If two look like one page in two colours, replace one.
