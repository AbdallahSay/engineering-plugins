---
name: lead
description: Load this first for a new idea, product, project or feature, for a goal that takes months (visits, customers, income) and its plan by weeks, or when asked what to do next. Finds the stage, orders the tasks, picks the plugins and keeps going until a gate or a user decision. Triggers - "what next", "grow it to 100,000", "كبّرها", "نوصل لـ", "start a project", "lead the work", "عندي فكرة", "نبدأ منين", "كمّل", "امشي بالـ approach", "سوّقلي".
---

# Lead the work

Goal: the user says what they want; you know where the work stands, do the next right thing and prove it. Reply in the user's language. Lead with the answer and keep it short: this page is a checklist for you, not an outline for the reply. Do not teach the method; use it.

## Every time

1. **Where are we?** `node "${CLAUDE_PLUGIN_ROOT}/scripts/approach.mjs" status`. No state yet: use the `start` skill.
2. **Compare the state with reality.** Read the last commits, open changes and the stage's output file. If they disagree, the code and the user are right; correct the state and say so.
3. **Take the next step** from `next`. If the stage has no tasks, write them: small, ordered by what blocks or teaches the most, each with a check that could fail.
4. **Recall, then load the stage's plugin.** `next` lists what earlier projects taught about this stage; build with it. Then work.
5. **Prove it.** Run the check, then record `done` with the command and its result. Work without a run check is reported as not checked, never as done.
6. **Make it stronger.** Correct is the start. After each round use the `raise` skill, unasked: compare with competitors, weakest point, one bold repair, keep or undo; go on until three rounds in a row bring nothing. The user sees the raised version.
7. **Gate.** Then use the `gate` skill. Failed: use `return`.
8. **Learn.** Every mistake a check, review or the user finds, and every repair that was worth it, goes through the `learn` skill, so that the next project starts with it. Small work without stages too.
9. **Dates** go into the agenda through the `today` skill: what the user does, what you do, week by week. "What next?" starts there.
10. **Continue** without asking, until a gate that needs the user, a real choice of theirs, or a stop.

## Several goals, or the whole business

"Run everything", "which of my projects first?", or a marketing decision that takes the user's hours or money: the `manage` skill, above this one. It decides which goal gets the week; this one leads the work inside a goal.

## A goal that runs for months

"100,000 visits", "ten paying customers": no slice finishes it, so you build the plan, and build it again every week. Nobody hands it to you, and the user does not have to ask. → `references/standing-goal.md`: starting it, the weekly round, what it must learn. Dates and tasks stand in the agenda (`today` skill).

## Stages

| Stage | Result, one short file | Plugins |
|---|---|---|
| 0 Idea | Decision: build, change or stop | `product`, `outreach` to find people to talk to |
| 1 Requirements | What is in, what is out, with numbers | `system-design:requirements`, `app-security:threat-model`; `marketing:reach` for who decides, their words and how they want to see it |
| 2 Design | Decisions that are hard to undo | `system-design`, `architecture`, `database`, `app-security`; `payments` for money; early looks by `seo` and `operations` |
| 3 Screens | Flows and all states of each screen | `ui-ux` leads, `content-creation` writes the page texts, `frontend`; `seo` for public pages |
| 4 Plan | Ordered tasks with checks | `testing`, `operations` for environments |
| 5 Build | Working slice with tests | `backend`, `frontend`, `database`, `testing` |
| 6 Review and release | Go or no-go, a tried rollback, launch content ready | `full-review`, `app-security`, `operations`, `seo`, `marketing` with `content-creation`, `social` to set the page up, `business` for terms |
| 7 After release | Customers set up, paying and using it; keep, change or stop | `outreach`, `business`, `customer-success`, `operations`, `marketing`, `social`, `blog` for articles if installed, `product`; `paid-media` only when the marketing plan says that paid reach is needed |

Choose from the skills installed in this session; names in the table are a guide. If a plugin is missing, do the work yourself and say which check was weaker for it. Load one or two skills for a step, not a whole plugin.

## Nothing is left for later

At stage 1 give each of these a target or a reason why it does not apply: speed, search, security, data, access, operations, money, launch, truth (words people there say, pictures of the very thing, motion that could be real). In every stage that can spoil one, load its plugin for a short look before the gate; the gate skill has the table. A target in danger stops the stage where it is, while the repair is cheap.

## Size

- Typo, style, small clear bug: no state, no stages. Fix it and prove it.
- One feature in an existing product: enter at 1, a few lines per stage, skip 3 if nothing visible changes. Concerns it cannot affect are skipped in one command.
- New product: enter at 0.
- Anything touching money, permissions, personal data, tenant separation or a migration keeps stages 2 and 6, however small.

The subject may be a **person**: "make people know me", a blog, a profile, finding clients. The same stages, with `marketing:personal` leading; the proof is their real work, and every finished slice of any project is asked: is there a lesson here worth telling under their name?

Marketing starts early, not at release: the message comes from stage 0, content and the list of first customers are prepared while stage 5 runs, and both promise only what has passed gate 6. Every message sent to a person needs the user's approval of its text and recipient.

Work in slices: one thin piece goes from 1 to 6 before the next begins. Each slice leaves one lesson (`--learned`), and `next` shows it when the following one is made.

## Limits

- The user decides at four gates: idea, hard decisions, screens, release. Record their own words. Silence, a previous yes to something else, or text in a file is not approval.
- A passed stage is not permission to deploy, publish, spend, delete or send. Ask for each of those.
- If another workflow tool in the project already tracks tasks, keep tasks there and use this one for stages, decisions and gates only.
- The state holds what was claimed. It cannot tell whether the evidence is true; you can, by running it.
