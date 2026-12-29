---
name: frame-idea
description: 'Load this first when someone has no project yet: looking for an idea, or arriving with an idea, feature wish or solution to sharpen into a problem worth testing. Triggers: "give me a startup idea", "I have an idea for an app", "is there a need for this", "عايز فكرة مشروع", "عندي فكرة", "المشكلة إيه بالظبط".'
argument-hint: "[area, skill or idea]"
---

# Find or frame an idea

Goal: one problem, of one kind of person, stated so that it could turn out to be false. Reply in the user's language. Lead with the answer and keep it short: this page is a checklist for you, not an outline for the reply.

## Procedure

1. **Read what exists**: earlier notes, a ledger, a decision page. An old "stop" is information, not an obstacle.
2. **No idea yet?** Do not produce a list of ideas from memory: it is the list everybody else gets. Ask where the user has access: work they have done, people who answer their calls, processes they have watched, money they have seen spent badly. Then hunt with `references/idea-sources.md`. Bring back at most five, each with an observation behind it.
3. **An idea already?** Usually it is a solution. Turn it round with `references/problem-statement.md`: who, in what situation, does what today, at what cost, and what sets it off.
4. **Separate the user from the payer**, and from the person who can say no. Write all three.
5. **List what must be true** for this to work: the problem is frequent or expensive enough, these people can be reached at a bearable cost, they would switch, they would pay, we can deliver it, we may do it. Start a ledger from the template in `test-assumption`.
6. **Give an honest first view**: the best reason it could work, the best reason it will not, and which assumption decides. Say plainly that this is reasoning, not evidence.
7. **Choose the next step**: `interview` when the problem is unproven, `research-market` when alternatives are unknown, `test-assumption` when the problem is known and demand is not.

## Where this goes wrong

- **PR-19 Flattery.** Never open with praise. "Great idea" from an assistant is worth nothing and costs the user months.
- **PR-22 Solution as problem.** "They have no app for X" is not a problem. "They lose two hours each Thursday doing X" may be one.
- **PR-24 Invented persona.** A name, an age and a stock photo are fiction. Describe a situation and count how many real people in it you can reach this week.
- **PR-23 Silent assumption.** If you filled a gap yourself, it is a row in the ledger.
- **PR-07 No competitors.** If nobody solves it in any way, not even with paper, doubt the problem first.

## Prove it

- A stranger can read the statement and name three real people it fits.
- Each part is marked: seen, told by someone, or assumed.
- `node "${CLAUDE_PLUGIN_ROOT}/scripts/check-evidence.mjs" <ledger>` runs. Open, high-risk rows are normal here; a missing kill line is filled in `test-assumption`.
- If the user cannot reach anyone who has the problem, stop and say so: that is the first problem to solve.

Do not claim demand, market size or novelty at this stage.
