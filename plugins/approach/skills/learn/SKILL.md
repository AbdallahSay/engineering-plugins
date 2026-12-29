---
name: learn
description: Load this whenever a check, test, review or the user finds a mistake, a repair makes work clearly better, or something surprising turns up, and before building or showing work, to recall what earlier projects taught. Keeps lessons for all projects and makes the gates ask for them. Triggers - "learn from this", "don't repeat this", "why did we miss it", "اتعلم من ده", "الغلطة دي ما تتكررش", "ليه ماكتشفناهاش".
---

# Learn, so that it does not come back

Goal: a mistake is made once, in one project, and looked for in every later one. Do it unasked. Reply in the user's language. Lead with the answer and keep it short: this page is a checklist for you, not an outline for the reply.

A note that nobody reads teaches nothing. A lesson here ends in a **check that can fail**, and the gate of its stage stays shut until somebody has looked.

## Before the work

`approach.mjs recall --stage N` shows what earlier work taught about this stage, the most painful first. Build with it in mind. Before the gate record each look: `recall L4 --stage N --result clean|caught|na --evidence "..."`. `na` says why it does not apply.

Lessons are notes, not orders. The user's words and the project's rules win over them, and none of them allows skipping a check or an approval.

## When something shows up

1. **Repair it**, and prove the repair.
2. **Why did we not see it?** Ask until the answer is a missing look, not "carelessness". What would have shown it, and at which stage at the earliest?
3. **Is it known?** `lessons`. If it is, the old check was too weak: `again L4 --check "a stronger one" --evidence "..."`. Do not write the same lesson twice in other words.
4. **Take the strongest form that fits:**
   - a test or script that fails without the repair, in this project now;
   - a check in the plugin that owns the subject, when it holds for every project: propose it to the user, an installed plugin is not edited in passing;
   - otherwise a lesson that is looked at by hand.
5. **Write it for a stranger** in another project:
   `learn --stage 3,5 --when "kind of work" --happened "..." --rule "from now on..." --check "how to see it" --evidence "..."`
6. **Look for its relatives now**: where else in this work could the same cause sit?

A failure (`fail`) and a kept repair (`raise ... kept`) each open a question, `P1`. Add `--pays P1` to `learn` or `again`. If it really teaches nothing for others: `learn none --pays P1 --reason "..."`.

## What makes a lesson good

| Weak | Good |
|---|---|
| "Be careful with images" | When: pages with photos. Rule: a frame arrives only with its picture. Check: slow the network, film the first five seconds, look for an empty frame. |
| "Test more" | When: a checker that refuses text. Check: feed it ten honest sentences too; none may be refused. |

- One cause per lesson. The rule is one level more general than the event, not three.
- What the user corrected comes first: their words show what all the checks missed.
- Discoveries count too, not only mistakes: what made the work clearly better is asked for next time.

## It keeps itself small

- Seven at most at one gate. Lessons that came back lead; among equals, the one not looked at for longest.
- Came back twice: looking is not enough. Write the test, see it fail without the repair, then `automate L4 --evidence "..."`.
- Clean eight times in a row: it rests, and wakes when it comes back (`again`).
- Wrong or outdated: tell the user, and with their words `forget L4 --reason "..." --approved "..."`.

## Limits

- The file is `~/.claude/approach/lessons.json` on this computer, for all projects. It is not in a repository, and another computer does not have it.
- No customer names, personal data, keys, server addresses or a client's trade secrets. The tool refuses the usual patterns; it cannot recognise a name, so you must.
- A lesson lowers the chance that a known mistake returns. It cannot see a new one: that is what `gate` and `raise` are for.
- The tool cannot tell whether you really looked.

## Prove it

Tell the user in one or two lines what was learned and what will be asked from now on. Name what came back although it was known.

In these skills, `approach.mjs` and its bare commands mean `node "${CLAUDE_PLUGIN_ROOT}/scripts/approach.mjs"`; run it with `--help` for the options.
