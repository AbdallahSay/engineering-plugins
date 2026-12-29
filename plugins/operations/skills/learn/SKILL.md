---
name: learn
description: Load this when the user wants to learn operations - Linux servers, releases, CI/CD, monitoring, backups, incidents - or asks for articles, talks, books or videos in English or Arabic. Picks two or three sources and one exercise. Triggers - "teach me DevOps", "SRE resources", "learn systemd", "اتعلم DevOps", "مصادر عن السيرفرات", "فيديوهات عربي".
---

# Learn

Two or three sources that answer the question now, and one exercise with a visible result. Reply in the user's language. Lead with the answer and keep it short: this page is a checklist for you, not an outline for the reply.

## Steps
1. What do they want to be able to *do*, and in how much time? Take it from the question.
2. Choose at most three from [the library](references/library.md), one line each on why. [Sources](references/sources.md) says what was really read for this plugin and where good sources disagree.
3. Explain the core in a few sentences first, with a case from their own system if one is open.
4. Give one exercise, in a test environment only:
   - **Release**: release and return within ten minutes, with the clock running.
   - **Server**: stop the service with `kill -9`; reboot; what came back?
   - **Certificate**: find out from outside how many days the *served* one has.
   - **Backup**: restore last night's to an empty database and open one record.
   - **Alert**: stop the site and time the message.
   - **Incident**: read one public report, stop before the cause, write three theories.
5. Offer the next step, not a course.

Teaching must not touch production. If the user has no test machine, use a local virtual machine or containers.

## Likely failures
OP-49 old material taught as current. OP-14 invented title, author, or command. OP-55 a list of twenty.

## Before you answer
Each link comes from the library or was opened now. Entries marked † were not studied: offer them as such. If a link is dead, say so; never guess an address.
