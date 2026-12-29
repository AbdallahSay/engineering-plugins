---
name: review
description: 'Load when judging, scoring or criticising a screen, page, app or animation, before a release, or to compare versions. Scores from rendered pictures with evidence, and sends each fault back to its cause. Triggers: "review the design", "critique", "rate this UI", "is it good", "راجع التصميم", "قيّم الواجهة", "إيه رأيك في الشكل", "نقد".'
argument-hint: "[page, address or pictures]"
---

# Judge what is on the screen

Goal: the few faults that matter, proven with a picture and sent to the right place. Reply in the user's language; code in English. Lead with the answer and keep it short: this page is a checklist for you, not an outline for the reply. Show the worst fault first, with its picture.

## Procedure

1. Get the goal, the audience and the project's rules. If unknown, state your assumption.
2. **Render**: phone, small, laptop; both themes; Arabic if it exists; empty, error and longest content; motion as frames. No pictures, no score.
3. Open every picture. Write down the first thing you see, before you read anything.
4. **Do the task** once, and count steps.
5. Break it: longest names, no data, 200% text, slow network, second click. → `references/worst-case.md`
6. **Score** ten points from 1 to 3 with evidence for each. → `references/scorecard.md`
7. Order findings by harm to the person. Keep five, unless asked for all.
8. **Send each back to its cause**: flow, content, visual, system, motion or code. A wrong step isn't repaired with colour.
9. After fixes, render and score again. Stop when nothing is weak, or when a round changes nothing that matters.

For your own work, prefer a fresh judge: the `design-critic` agent with pictures and goal, without your opinion. Real people beat both. → `references/usability-test.md`

## A finding

What the person does, what goes wrong, the picture, the cause, the smallest repair, severity: blocks, slows, or untidy. Praise only what must survive the repair.

Scores are judgement from pictures. Say so. Never write what users felt, unless users were asked.

## What it receives

`findings` from `full-review`: first reproduce one at the size and state named. If it can't be reproduced, say so and don't redesign around it. A finding without a cause gets one before a repair. Answer each with fixed, refused with a reason, or not reproduced.

`design-notes` from `marketing`, `content-creation` or `paid-media`: work is waiting because the design doesn't show what the customer wanted. First open the source of that wish; an opinion of ours is not a customer. True: go back to `ideas` or `design`, not to decoration, and render again. Then tell the sender what changed, so held work starts from new pictures. Not true: answer with the picture and the source.

## Most likely mistakes here

UX-27 invented reactions · UX-28 invented rules · UX-49 judged from code · UX-56 useful thing removed · UX-58 weakened check · UX-59 filled-in approval · UX-61 flattering score.

## Prove it

- `node "${CLAUDE_PLUGIN_ROOT}/scripts/shots.mjs" <page> --out <new folder> --full`
- Every score names its picture. List what wasn't rendered.
