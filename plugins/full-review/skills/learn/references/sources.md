# What was studied, and what it changed

Read by the AI that wrote this plugin, in December 2026. **Full**: the whole text. **Part**: the sections that matter here. No video was watched and no transcript was available, so nothing here rests on a video. Pages used for one fact only are linked beside that fact.

## Reviewing

| Source | Read | What it changed |
| --- | --- | --- |
| [Google, code review guide](https://google.github.io/eng-practices/review/) | Full: what to look for, speed, comments, disagreement, order of reading; part: small changes | `findings`: main file first; blocking or not; "later" seldom comes |
| [Software Engineering at Google, ch. 9](https://abseil.io/resources/swe-book/html/ch09.html) (2020) | Part | `findings`: 200 lines, as one of three differing limits |
| [Conventional Comments](https://conventionalcomments.org/) | Most of it | `findings`: every remark says whether it blocks |
| [Expectations of code review, Microsoft](https://www.microsoft.com/en-us/research/publication/expectations-outcomes-and-challenges-of-modern-code-review/) (2013) | Part | `findings`: 14% defects; explain the change or you haven't reviewed it |
| [SWR-Bench](https://arxiv.org/abs/2509.01494) (2025) | Part | Disproof table; FR-25 |
| [Code as a crime scene](https://adamtornhill.com/articles/crimescene/codeascrimescene.htm) | Part | Hotspots and "changes together" in both repository scripts |

## AI and proof

| Source | Read | What it changed |
| --- | --- | --- |
| [ImpossibleBench](https://arxiv.org/abs/2510.20270) (2025) | Part | FR-16: read-only tests and a way to stop and report |
| [Patches that pass but are wrong](https://arxiv.org/abs/2503.15223) (2025) | Part | FR-01: the 7.8% |
| [METR, would maintainers merge?](https://metr.org/notes/2026-03-10-many-swe-bench-passing-prs-would-not-be-merged-into-main/) (March 2026) | Part | FR-01: green is not accepted |
| [METR, speed trial](https://arxiv.org/abs/2507.09089) (2025) | Abstract | FR-01: feeling is not evidence |
| [Sycophancy](https://arxiv.org/abs/2310.13548) (2023) | Part | FR-30: which new fact changed the verdict? |
| [Limits of self-correction](https://arxiv.org/abs/2310.01798) (2023) | Part | FR-32: a fresh reader |
| [Invented packages](https://arxiv.org/abs/2406.10279) (2024) | Part | FR-39: every new package is a lead |

## Failure, release and incidents

| Source | Read | What it changed |
| --- | --- | --- |
| [Simple testing, OSDI 2014](https://www.usenix.org/conference/osdi14/technical-sessions/presentation/yuan) | Part | `races-and-failure`: read each `catch` |
| [How complex systems fail](https://how.complexsystems.fail/) | Most of it | `postmortem`: chain of conditions, no extra barriers |
| [SEC order on Knight Capital](https://www.sec.gov/files/litigation/admin/2013/34-70694.pdf) (2013) | Part: the facts | `deploy-overlap`: four rules. Replaced second-hand accounts |
| [GitLab 2017](https://about.gitlab.com/blog/postmortem-of-database-outage-of-january-31/) | Full | Backup questions; "which machine?"; restore time |
| [Cloudflare 2019](https://blog.cloudflare.com/details-of-the-cloudflare-outage-on-july-2-2019/) | Part | Settings are releases; a way in when your own tools are down |
| [Cloudflare, 18 November 2025](https://blog.cloudflare.com/18-november-2025-outage/) | Part | `first-hour`: failure in a rhythm; coincidence |
| [AWS, hands-off deployments](https://aws.amazon.com/builders-library/automating-safe-hands-off-deployments/) | Part | `rollback-and-watch`: first copy judged by its own numbers |
| [Google SRE: canarying](https://sre.google/workbook/canarying-releases/) | Part | Same file: when a small sample says nothing |
| [Google SRE: launches](https://sre.google/sre-book/reliable-product-launches/) and [checklist](https://sre.google/sre-book/launch-checklist/) | Part of each | `go-no-go`: every question must earn its place |
| [Google SRE: data integrity](https://sre.google/sre-book/data-integrity/) | Part | `slow-failures`: how far back can you go? |
| [Google SRE: managing incidents](https://sre.google/sre-book/managing-incidents/) | Part | `first-hour`: one person changes things |
| [Google SRE: postmortem culture](https://sre.google/workbook/postmortem-culture/) | Part | `postmortem`: one owner, checkable actions |
| [Etsy, facilitation guide](https://extfiles.etsy.com/DebriefingFacilitationGuide.pdf) (2016) | Part | `postmortem`: "how", not "why"; talk before actions |
| [Parallel change](https://martinfowler.com/bliki/ParallelChange.html) | Part | `deploy-overlap`: schema change in steps |
| [Feature toggles](https://martinfowler.com/articles/feature-toggles.html) | Part | `slow-failures`: expiry date for flags |

## Law, in Arabic

| Source | Read | What it changed |
| --- | --- | --- |
| [Egypt, Law 151 of 2020](https://mcit.gov.eg/Upcont/Documents/Reports%20and%20Documents_1232021000_Law_No_151_2020_Personal_Data_Protection.pdf) | Part: four pages of the scan | `privacy`: one year to comply, processor duties, 72 hours |
| [Egypt's regulator, questions and answers](https://pdpc.gov.eg/faq) | Full | `privacy`: notice to people, transfers, marketing, sensitive data |
| [Saudi implementing regulation](https://www.uqn.gov.sa/details?p=23595) (2023) | Part: articles 24 and 32 | `privacy`: breach notice and officer |

## Where good sources disagree

| Question | Positions | What decides |
| --- | --- | --- |
| How large may a change be? | 100, 200, or 200 to 400 lines | Can one person hold its one purpose in mind? |
| Approve with open remarks? | Yes, trust the author; or clean up now | Does it make the code worse, and will the author still be here? |
| Try the new version on a few first? | AWS and Google: always | Is there enough traffic for the numbers to mean something? |
| Must an incident review produce actions? | Google: yes; Etsy: learn first | Were users harmed? Then both, in that order |

## Not studied

Every video in `library.md`, the OWASP review guide, the Google case study, and the text of Egypt's Decision 816. They are listed for you, and nothing here is claimed from them.
