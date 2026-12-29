---
name: safety
description: Load this for who owns a social page and who can get in - before opening one, giving someone access, when an employee or agency leaves, after a suspicious message, and when a page is hacked, locked or lost. Triggers - "page hacked", "give access", "agency has our page", "lost the password", "الصفحة اتهكرت", "الموظف مشي ومعاه الصفحة", "صلاحيات الصفحة".
argument-hint: "[page and platform] [what happened]"
---

# Keeping the page

Goal: the business owns its page, two trusted people can get in, and nobody else. Reply in the user's language. Lead with the answer and keep it short: this page is a checklist for you, not an outline for the reply.

**Hacked right now?** Go to `references/hacked.md` first.

## Before anything

You never ask for, receive, type or store a password, code or recovery key. If the user pastes one: say so, do not repeat it, and ask them to change it. Changing access is the user's action in the app; you give the steps and check the result with them.

## Steps

1. **Who owns it?** Not "who posts". Which login could delete the page today? Fill in the ownership part of `${CLAUDE_PLUGIN_ROOT}/assets/page-setup.md`.
2. **Roles, not shared passwords**: `references/roles.md`. Two people with full control, everybody else with the least that their work needs.
3. **Two-step login** for each person with access, with an app or key rather than text messages where possible. Recovery codes on paper, in a place two people know.
4. **Address and phone** of the login belong to the business and will still exist when somebody leaves.
5. **Connected apps**: list them, remove what nobody recognises.
6. **Every three months, and on the day somebody leaves**: `references/leaving.md`.
7. **Messages** about "copyright", "verification" or "your page will be deleted": do not open their links. Look inside the app itself.

## Likely failures here

- SO-42 the page sits in an employee's or agency's account
- SO-43 one password in a chat group
- SO-44 people who left still have access
- SO-47 a fake support message
- SO-46 codes or tokens in a project file

## Prove it

- Two people opened the page's access list on their own screens and read out who is in it. "Should be fine" is not a check.
- Say which menus you know from an official page and which you did not open. Menus change.
- For a lost or hacked page: say what is still controlled, what is not, and that only the platform decides on recovery. Promise nothing.
- An argument about who owns a page is not solved by going in secretly: give the evidence to collect and advise a lawyer.
