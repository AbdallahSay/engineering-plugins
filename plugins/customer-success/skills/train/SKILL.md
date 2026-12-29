---
name: train
description: 'Load this to teach a customer or their staff to use the product: short sessions, one-page guides, short phone videos with a script, in dialect, and what to do when staff change. Triggers: "write a guide for the cashier", "training session", "how-to video script", "اعمل شرح", "درّب الموظفين", "الموظف مشي".'
argument-hint: "[task, who does it, language or dialect]"
---

# Teach one job at a time

Goal: a named person does a real task alone, on their own phone, next week too. Reply in the user's language. Lead with the answer and keep it short: this page is a checklist for you, not an outline for the reply.

## Procedure

1. Open the product in the version the customer has, and do the task yourself. Take each button's name from the screen. No access? Mark each step "to confirm" and ask.
2. Choose **one task** that the person needs this week: change a price, hide a sold-out item, answer a booking. Leave the rest.
3. Ask who does it: owner, manager, cashier; phone model; reads comfortably, or prefers voice?
4. Choose the form in `references/guides.md`: improve the screen, one line in the chat, one page (`assets/one-page-guide.md`), or a video under a minute.
5. Session: they hold the phone, you don't. Show once, they do it, they do it again alone with a real item.
6. Train **two** people, and give each their own sign-in.
7. Three days later look whether it was done without you. If not, the guide or the screen is wrong, not the person.
8. The user approves any text or video before it goes to the customer.

## Staff leave

Plan for it: small businesses change staff often. When someone goes, the owner removes that sign-in the same day, names the next person, and that person gets the one-page guide and ten minutes. Shared sign-ins make this impossible. Details in `references/guides.md`.

## Likely failures in this job

- **CS-07** everything in one session.
- **CS-08** one trained person, one shared password.
- **CS-09** steps for a button that does not exist, or no longer.
- **CS-11** a tone that makes the learner feel slow.
- **CS-15** a real customer's data in a training screenshot.

Explained in `ai-pitfalls`.

## Neighbours

`product` and `frontend` improve a screen that needs explaining to everybody. `support` keeps the known answers. `marketing` or a content plugin makes public videos.

## Prove it

- Follow the written guide word for word, as someone who has never seen it. Each step must match the screen; note version and date on the guide.
- The learner did the task alone, twice: write who, what and when.
- If a step fails, correct the guide before the session.
- May not be claimed: "trained" for people who only watched, or "the guide is right" for a version you did not open.
