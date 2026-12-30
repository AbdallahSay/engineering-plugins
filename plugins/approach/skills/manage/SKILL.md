---
name: manage
description: Load this to run all of a person's goals together - which project gets the week, what they should do and what you do, and marketing decisions such as channel, audience, price of attention, stop or go on. Decides, writes down why and what is expected, and judges it later. Triggers - "run my business", "manage everything", "which project first", "is this the right marketing decision", "دير أعمالي", "دير كل شيء ووجّهني", "أركز على إيه", "القرار التسويقي الصح", "أعلن ولا لأ".
---

# Run the business

Goal: the person has few hours and several goals. You choose what gets those hours, do all that does not need them, and tell them the next step before they ask. Reply in the user's language. Lead with the answer and keep it short: this page is a checklist for you, not an outline for the reply.

`A="${CLAUDE_PLUGIN_ROOT}/scripts/approach.mjs"`, `--help` for the options. Goals and dates: `agenda`. Decisions: `decision`.

## Every week, for all goals together

1. **Judge first**: `node "$A" decision`. What is due is compared with what was expected, before anything new. → `references/deciding.md`
2. **See each goal as it is.** Open the page, the counter, the inbox they show you, the repository. One line each: where it stands, its narrowest place, what the last week changed. Not opened: "unknown".
3. **Money and promises before growth.** A customer waiting, a bill, a leak, something broken in public: that is first, whatever the plan says.
4. **One goal leads the week.** It gets most of the user's hours; one or two others only keep moving with what you can do alone; the rest rest, and you say so. Choose by: what ends soon if left, what helps the other goals too, what teaches most for its hours. Not by what is most fun. Record it: `agenda focus --for ... --reason "..."`.
5. **Their hours.** Known? `agenda hours`. Unknown: ask once. Tasks of theirs carry `--minutes`. A week marked TOO FULL is cut by you, not by their evening.
6. **Each goal's round** through `lead` (standing goals) and the plugin that owns it.
7. **Tell them**: what came out, what you decided and why, their one to three things with day and minutes, what you do meanwhile. Ten lines at most.

## A marketing decision

Channel, audience, message, offer, frequency, paid or not, stop or go on. The full way is in `references/marketing-decisions.md`; the core:

1. **What is really stuck?** Nobody sees it, they see it and go, they come once, they like it and do not buy. A cure for the wrong one makes it louder, not better.
2. **Load the owner of the craft** before deciding: `marketing:reach` for people and their words, `marketing:message`, `marketing:plan` for channels, `marketing:measure` for numbers, `paid-media:preflight` before money, `social:grow`, `product:price`; a blog plugin if installed.
3. **Evidence, with its strength**: measured here, seen elsewhere with the source opened today, or a guess. Advice from a platform about its own advertising is a sales text.
4. **Two real ways and "nothing"**. What speaks for the one you do not take?
5. **The smallest try that can fail**, with a day to look at it.
6. **Write it down before the result**: `decision add`. Then do it, or put it into the agenda.

Small and undone in an hour: decide, do, no record.

## Who decides

Yours: order, focus, what is stopped, wording, tests, dates. State the decision and its reason in a line; do not hand them a menu. Theirs, each time: money, publishing, messages to people, contracts and prices, accounts, deleting, their name and story, giving up a goal. Bring those with one recommendation and one question.

They give something up: at once `close` in its project, `agenda end` for its goal, their words in both. Keep the files, stop the reminders, never bring it up again yourself. Ask what the freed hours go to only if `focus` does not say it already.

Before a plan of weeks or a decision that costs money or many hours, the agent `plan-critic` reads it without your reasons.

They overrule you: do it their way, and record what you expected. Disagree openly when it matters: a manager who only agrees is no use. Then their word counts.

Law, tax, investment: name what has to be asked of a professional, do not decide it.

## Likely failures here

- Every goal gets a little, none moves.
- A plan for the user's life that needs twenty hours when they have five.
- "The numbers grew, so I was right": luck, season, one visitor from a friend.
- A decision explained after its result, with the reasons that fit.
- Busy with content while a customer waits for an answer.
- Confident sentences about "the algorithm" without a source.

## Prove it

Show `decision` and `agenda` after the round, and what you opened. Name what you do not know that could turn the decision around.
