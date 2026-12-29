---
name: gate
description: Load this before calling a stage, slice or feature finished, and before moving to the next stage. Checks the gate with evidence and records pass or fail. Triggers - "are we ready to move on", "is this stage done", "ready to release", "نعدّي للمرحلة اللي بعدها؟", "كده خلصنا؟", "جاهز للإطلاق؟".
---

# Check the gate

Goal: an honest answer to "can the next stage rely on this?" Read `references/gates.md` for the stage's conditions. Reply in the user's language. Lead with the answer and keep it short: this page is a checklist for you, not an outline for the reply.

1. **Collect evidence from now**, not from memory: run the command, open the page, read the file. An earlier result counts only if nothing it depends on has changed.
2. **Try to fail it.** Name the most likely way this result is wrong and look there. For stages 2 and 6, and for money, permissions, tenants or migrations, use an independent reviewer that gets the files and not your opinion.
3. **Mark each condition**: met with evidence, not met, or not checked. "Not checked" is never counted as met. One unmet condition is a fail, unless the user accepts that risk in their own words.
4. **Look ahead.** Speed, search, security, data, access, operations, money, launch and truth are judged in the stages that can spoil them, not where they show. `next` lists what this gate still needs: `references/early-checks.md`. Then ask: what would the plugin of the next stage send back? Fix that now.
5. **Stronger?** Stages 2, 3 and 5 do not pass without the `raise` skill's rounds. A gate that only asks "is it wrong?" lets the forgettable through.
6. **Known mistakes.** For each lesson `next` lists, look for it in this result and record the look (`recall`); the gate stays shut without it, and while a failure or kept repair has taught nothing (`learn`).
7. **Record.**
   - Pass: `approach.mjs pass N --evidence "..." --uses D1,D2`. List every decision the result depends on; this is what lets a later change reopen the right gates and no others. When unsure, include it.
   - Stages 0, 2, 3 and 6 also need `--approved "the user's words"`. Show the result and what it costs to be wrong, then ask.
   - Fail: use the `return` skill.

## Signs of a false pass

- All lessons were ticked `clean` or `na` in one go, with the same sentence as evidence.
- A picture, word or movement passed because it loads, fits and runs. Nobody asked whether it is so.
- A concern was skipped because "we do it later".
- Marketing is asked to make up for a design that customers would not want. Return to stage 3.
- The evidence is a sentence such as "works correctly", with no command, number, file or person.
- A test was changed, skipped or loosened in the same work that made it pass.
- The check ran on other code than the code being released.
- Conditions were rewritten after seeing the result.
- Every condition was met at the first try in a large piece of work. Look again.

In these skills, `approach.mjs` and its bare commands mean `node "${CLAUDE_PLUGIN_ROOT}/scripts/approach.mjs"`; run it with `--help` for the options.
