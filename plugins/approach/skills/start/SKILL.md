---
name: start
description: Load this to put a new or existing project on the approach when it has no recorded state, or when the recorded stage looks wrong. Finds the real stage from evidence. Triggers - "which stage are we in", "set up the approach", "take over this project", "احنا في أنهي مرحلة", "طبّق الـ approach على المشروع".
---

# Find the starting stage

Reply in the user's language. Lead with the answer and keep it short: this page is a checklist for you, not an outline for the reply.

## New idea
Nothing exists except a wish: `init --name "..."` and begin at 0. If the user already has proof of demand (people paying, signed, or using a manual version), ask for it, record it as the evidence of gate 0, and move on.

## Existing project
Do not start at the stage where the code is. Start at the **earliest stage whose gate has no evidence**.

1. Read project rules, README, decisions, requirements, schema, tests, CI and the last commits. Read only.
2. Go through the gates in the `gate` skill from 0 to 7. For each: **proven** (name the file, test or fact), **claimed** (a document says so, nobody checked) or **missing**.
3. Judge gaps by harm, not by order. A product with paying users does not need interviews to prove the idea; a product with tenants and no isolation test does need that test now.
4. Show one table: gate, state, evidence, what is missing, cost of leaving it. Recommend the entry stage and the first three tasks.
5. Record it: `init --entry N --reason "..."`, then the target of each concern (`concern`; for a running product, measure the present value first), then the decisions already in force (`decide`), marking as approved only those the user really approved.

Do not write documents after the fact to fill gaps. A requirement nobody will read is not evidence. Write down only decisions that later work relies on.

## Work in progress
Uncommitted or half-finished work is somebody's. Find out what it is and ask before building on it or moving it.

## Then
Look at what earlier projects taught: `lessons`. Name the ones that fit this kind of work; they belong in the first version, not in its repair.

Say in a few lines: the stage, why, the next three tasks, what needs the user. Continue with the `lead` skill.

The state lives in `.approach/state.json`. It contains decisions and evidence text, so keep secrets, customer names and personal data out of it, and ask before committing it to a public repository.

In these skills, `approach.mjs` and its bare commands mean `node "${CLAUDE_PLUGIN_ROOT}/scripts/approach.mjs"`; run it with `--help` for the options.
