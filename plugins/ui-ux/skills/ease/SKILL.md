---
name: ease
description: 'Load when an interface must be easier: fewer steps, first use without help, phone in one hand, older eyes, weak readers, slow network, or people make mistakes or give up. Triggers: "easier", "simplify", "confusing", "mobile", "too many clicks", "أسهل", "بسّط", "معقدة", "الموبايل", "كبار السن", "الزباين مش فاهمة".'
argument-hint: "[screen or task, and who uses it]"
---

# Make it easy

Goal: a person who has never seen it finishes the task, on their phone, today. Reply in the user's language; code in English. Lead with the answer and keep it short: this page is a checklist for you, not an outline for the reply.

## Procedure

1. Read any evidence of real trouble: support messages, recordings, abandoned steps. Without evidence, say that you are judging, not reporting.
2. Name the hardest realistic person and moment: one hand, sun on the screen, weak signal, little reading, first time.
3. **Count before**: screens, decisions, fields, characters typed, things to remember.
4. Cut in this order: remove it, do it for them, give a default, ask later, explain. Explaining is the last choice.
5. **Count after.** Fewer steps only counts when each step didn't get harder.
6. Check the points below, then test. → `references/people.md`, `references/mobile.md`

## Check quietly

- The main action is visible without scrolling or guessing, and within thumb reach.
- Things that act look as if they act. Icons have words, except the few everyone knows.
- Familiar pattern first. An unusual one needs a gain you can name.
- Input forgives: spaces, Arabic and Latin digits, أ and ا, the wrong keyboard.
- Nothing must be remembered from one screen to the next.
- It answers a tap at once, and says so when the network doesn't.
- Text can grow to twice its size. Targets are 44 px or more, with space between them.

## What it receives

`customer-signals` (from `customer-success`): what people said and how many of how many. First test: read one original message behind the first signal. One loud complaint is a lead, not a finding. Without this handover, say that ease was judged and not measured.

## Most likely mistakes here

UX-27 made-up user reaction · UX-31 asks too much · UX-32 clever over familiar · UX-33 shrunk desktop, small targets · UX-34 hover only · UX-38 access lost.

## Prove it

- `node "${CLAUDE_PLUGIN_ROOT}/scripts/shots.mjs" <address> --out <new folder> --sizes small,phone`
- Counts before and after, in the reply.
- Real people when it matters: `ui-ux:review` has a small usability test. Never write what users "will" feel.
