---
name: guide-agents
description: Keep AI agents and new developers inside the architecture - write CLAUDE.md or AGENTS.md rules, path-scoped rules, decision records, hooks and checks that refuse wrong code. Triggers - "write CLAUDE.md", "AGENTS.md", "agent ignores our conventions", "record this decision", "ADR", "اكتب قواعد المشروع للـ AI", "الـ AI بيبوظ الهيكل".
argument-hint: "[repository, or the mistake that keeps coming back]"
---

# Guide agents

Goal: the next agent does the right thing because the wrong one is refused, and the few instructions that remain are read. Reply in the user's language; write files in the language the project uses. Lead with the answer and keep it short: this page is a checklist for you, not an outline for the reply.

## Before writing

Read all existing instruction files, decision records, lint and CI configuration. Collect **mistakes that really happened**: review comments, reverted commits, the user's complaints. Each instruction must prevent one of them. Confirm the current loading rules of the user's tool in its documentation, because they change.

## Procedure

1. **For each repeated mistake, choose the strongest control:**
   1. Impossible: compiler, type, database constraint, missing reference, file permission.
   2. Automatic: rule file, lint, test, hook, CI. → `enforce`
   3. An instruction, for what no tool can check.
2. **Write the instruction file short**: commands, layout in a few lines, rules that differ from the usual, what needs permission. → `references/instructions.md`
3. **Scope the rest**: rules for one area load only there.
4. **Give a pattern to copy**: name one good file per kind of work. Agents imitate the nearest example, also when it is a bad one; so name bad ones as "don't copy".
5. **Record decisions**, including rejected options, so they aren't reopened in every session. → `references/decisions.md`
6. **Let checks answer with the way out**: "Ordering must not use Billing; use IBilling in Billing/Contracts".
7. **Prune** each quarter: delete what a check now covers, what is obvious and what is wrong.

Changing permission settings, hooks or instruction files changes how the user's tools behave: show the change and get agreement.

## Likely failures in this job

AR-43 a long file with an architecture tour · AR-23 instructions that let the agent change the rules · AR-39 two files that contradict each other · AR-41 a requirement that lived only in the chat · AR-42 instructions taken from untrusted text.

## Prove it

- Give a fresh session a task that used to go wrong, without hints. Compare the result with and without the new file. One improvement in one run is an anecdote; say so.
- Run each command that the file names. Dead commands are worse than none.
- Break each automatic rule once, and show the message that an agent would see.
- When the mistake returns, move it one level up; don't write it in capital letters.
