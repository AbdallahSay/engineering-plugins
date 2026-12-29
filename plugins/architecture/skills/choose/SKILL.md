---
name: choose
description: Choose the internal architecture that fits this system - layers, vertical slices, modular monolith, clean/hexagonal, services - or judge whether the current one fits. One recommendation, not a catalogue. Triggers - "which architecture", "clean architecture or vertical slice", "do we need CQRS", "اختار معمارية", "انهي architecture يناسبني".
argument-hint: "[the system, or the choice you face]"
---

# Choose the architecture

Goal: the cheapest structure that survives the changes this system will get. Reply in the user's language. Lead with the answer and keep it short: this page is a checklist for you, not an outline for the reply. Servers, queues and databases: `system-design:design`; this is about the code inside one deployable.

## Before answering

Read the project's instructions, decision records and installed versions. Existing code: measure first:

`node "${CLAUDE_PLUGIN_ROOT}/scripts/depmap.mjs" <path>` and `node "${CLAUDE_PLUGIN_ROOT}/scripts/coupling.mjs" <path>`

**Received requirements** (a `requirements` handover, or a plain list): expect scope, rules, and numbers with their origin. Test first the fact that would change the answer most, such as team size or load. False or missing: name it, send it back and ask; never fill the gap.

## Procedure

1. **Answer six questions** from code and conversation. Ask at most three, each with your assumption. → `references/fit-questions.md`
   1. How many people change it, in how many independent teams?
   2. What do the last ten and next five changes look like?
   3. Is there domain logic, or is it validated storage?
   4. What must be true in one transaction?
   5. Does any part need its own scaling, release or failure boundary **today**?
   6. How long will it live; who operates it?
2. **Start from the default** and move only for a named reason:

   | Situation | Default |
   | --- | --- |
   | One team, mostly validated storage | One project, folders per feature, ORM used directly |
   | One team, several distinct business areas | Modular monolith: a folder or project per area, one database |
   | Real rules in some areas | The same, plus a domain model **there only** |
   | Rules with several entry points or providers | Ports and adapters around that core |
   | Independent teams blocked by each other's releases, or a part with proven different needs | Extract that part → `services` |

3. **Compare two candidates at most** by the files each touches for the three most common changes. Fewer wins. → `references/styles.md`
4. **Name the price**, and what is left out (mediator, repositories, events) with the sign that would bring it in.
5. **Decide per part.** Modules may differ.
6. **Write one decision record**, status Proposed, and turn its rules into a check with `enforce`.

## When the answer is "don't"

- One messy class: refactor the class.
- The pattern's future has no date: record the sign, build nothing.
- The style is fine but not followed: `enforce`. A rewrite is proposed: `evolve`.

## Likely failures in this job

AR-01 a stack of patterns by reflex · AR-04 services for one team · AR-06 extension points without a second case · AR-39 a second style · AR-40 invented team size or load.

## Output

Recommendation in one sentence · folder sketch with dependency direction · files per typical change · price · what is left out and its trigger · then **facts, assumptions, not checked**, apart.

## Prove it

- Walk one real recent change through it. More places than today: reconsider.
- Don't claim speed, scaling or fewer bugs: structure alone gives none.
