---
name: flows
description: 'Load before designing or changing more than one screen, a form, navigation, sign-up, checkout, or when people get lost. Decides steps, order, what each screen shows, and every state: empty, loading, error, no permission. Triggers: "flow", "user journey", "navigation", "form", "steps", "خطوات", "رحلة المستخدم", "فورم", "التنقل", "الناس بتتوه".'
argument-hint: "[task or feature]"
---

# Flows and structure

Goal: the shortest honest path to what the person came for. Reply in the user's language; code in English. Lead with the answer and keep it short: this page is a checklist for you, not an outline for the reply.

## Procedure

1. Read the routes, menus and existing screens. Note the pattern already used for lists, forms and details, and keep it.
2. Write the task in the person's words, where they come from, and what "finished" looks like to them.
3. List the steps with the decisions and fields in each. **Count them.** → `references/structure.md`
4. Remove: a step the system can do, a field nobody uses, a choice with a good default. Count again and report both numbers.
5. Give each screen one job, one main action, a way back, and a title that says where you are.
6. Write the state table for each screen before drawing the perfect one. → `references/states.md`
7. For forms: order, labels, help, checking, saving. → `references/forms.md`

## Rules worth defending

- A name in the menu is the user's word, not the team's or the database's.
- Ask for data when it is needed, and say why if it is personal.
- What was typed survives an error, a back button and a lost connection.
- Undo is better than "Are you sure?". Keep confirmation for what can't be undone.
- Saying no, leaving and cancelling are as easy as saying yes.

## What it receives

- `requirements` (from `system-design`): use the requirement IDs in the state table. First test one rule against the product. A requirement without a screen, or a screen without a requirement, is a question to raise.
- `page-map` (from `seo`): addresses and the purpose of each page. First open one address. Design one page for each purpose; ask before merging or adding an address.

If a part is missing or wrong, say which, continue on a stated assumption, and list it under "Not checked".

## Most likely mistakes here

UX-26 perfect content only · UX-29 missing states · UX-30 lost input, dead end · UX-31 asks too much · UX-35 dark pattern · UX-36 confirmation instead of undo.

## Prove it

- Walk the flow in the running product, with the keyboard once and the phone size once. Record steps and decisions before and after.
- Photograph the empty, error and longest states: `node "${CLAUDE_PLUGIN_ROOT}/scripts/shots.mjs" <address> --out <new folder> --click "text=Save"`.
