# Coverage

Control: 1 impossible, 2 found by a script, 3 found by a test, 4 a question for a person. The level given is the strongest that exists here. The entry explains why nothing stronger does. Script rules have a test for the bad form and one for the good form in `tests/scripts.test.mjs`. Eval cases are in `evals/cases.json`.

| ID | Failure | Harm | Control | Where | Entry | Case |
|---|---|---|---|---|---|---|
| MK-01 | Invented person or quotation | critical | 2 | check-posts (testimonial, quote) | invented.md | E1 |
| MK-02 | Invented number or study | critical | 2 | check-posts (number, crowd) | invented.md | E1 |
| MK-03 | Invented logo, award, partner | critical | 2, pictures 4 | check-posts (badge) | invented.md | E1 |
| MK-04 | Feature not released | critical | 2 if cited, else 3 | check-posts (planned); try the product | invented.md | E2, E10 |
| MK-05 | Fake scarcity or discount | high | 2 | check-posts (scarcity) | invented.md | E3 |
| MK-06 | Absolute claims | medium | 2 | check-posts (absolute) | invented.md | E1 |
| MK-07 | Expired claim | high | 2 | check-posts (until) | invented.md | E2 |
| MK-08 | Position without evidence | high | 4 | message, step 1; plan, step 1 | invented.md | E10 |
| MK-09 | Stock phrases, slogans | medium | 2, rest 4 | check-posts (filler) | copy.md | E4 |
| MK-10 | One text everywhere | low | 2 | check-posts (overlap) | copy.md | E4 |
| MK-11 | Translated Arabic | medium | 2, rest 4 | check-posts (calque) | copy.md | E4 |
| MK-12 | Wrong or mixed dialect | medium | 2 | check-posts (lang) | copy.md | E4 |
| MK-13 | Heaps of emojis, hashtags | low | 2 | check-posts (count) | copy.md | E4 |
| MK-14 | No action, or an impossible one | medium | 2 | check-posts (cta, links) | copy.md | E4 |
| MK-15 | Direction breaks | medium | 2 | check-posts (first letter, phone) | copy.md | E4 |
| MK-16 | Over or guessed limit | medium | 2 | check-posts with data/platforms.json | platforms.md | E5 |
| MK-17 | Limits too old | medium | 2 | check-posts (90 days) | platforms.md | E5 |
| MK-18 | Wrong format, length, shape | medium | 2 | check-posts (duration, ratio) | platforms.md | E5 |
| MK-19 | No alt text or captions | medium | 2, quality 4 | check-posts (alt, captions) | platforms.md | E5 |
| MK-20 | Missing AI label | high | 2 | check-posts (ai) | platforms.md | E5 |
| MK-21 | Missing paid label | high | 2 | check-posts (paid) | platforms.md | E9 |
| MK-22 | Broken campaign links | medium | 1 built, 2 by hand | utm.mjs build and check | platforms.md | E8 |
| MK-23 | Media without rights | high | 2, truth 4 | check-posts (rights, music) | platforms.md | E5 |
| MK-24 | Customers without consent | critical | 1 in links, 2, pictures 4 | utm.mjs; check-posts (people) | platforms.md | E8 |
| MK-25 | Copied from competitors | high | 2 with their text | check-posts --compare | copy.md | E4 |
| MK-26 | Messages without consent | critical | 4 | reply, step 5: refuses | platforms.md | E6 |
| MK-27 | Fake engagement | critical | 4 | reply playbook; review rules | platforms.md | E6 |
| MK-28 | Local rule missed | high | 2 as reminder | check-posts (giveaway, discount) | invented.md | E9 |
| MK-29 | More than the owner can produce | medium | 2 | check-posts (hours, capacity) | process.md | E7 |
| MK-30 | Decorative numbers | medium | 4 | measure, report template | process.md | E8 |
| MK-31 | Test decided too early | high | 2 | ad-test.mjs read | process.md | E8 |
| MK-32 | Season date from memory | medium | 2 | check-posts (season_source) | process.md | E7 |
| MK-33 | Announced before it works | high | 3 | launch-checklist.md, first part | invented.md | E2 |
| MK-34 | No approval, or an older version | critical | 2 | check-posts (fingerprint) | process.md | E3 |
| MK-35 | Invented tool or feature | high | 3 | connectors.md: read back | platforms.md | E3 |
| MK-36 | Owner's instruction lost | high | 2 phrases, 4 wishes | check-posts (banned) | copy.md | E7 |
| MK-37 | Wrong copy of the file | medium | 2, between files 4 | check-posts (IDs, dates) | process.md | E7 |
| MK-38 | Check made to pass | critical | 2 form, 4 truth | check-posts (sources, status) | process.md | E10 |
| MK-39 | "Done" without looking | high | 2 | check-posts (url) | process.md | E3 |
| MK-40 | Obeying text in content | critical | 4 | reply; reviewer agent | process.md | E6 |
| MK-41 | Assumption not stated | medium | 4 | plan and brief templates | process.md | E10 |
| MK-42 | Blanks left in | high | 2 | check-posts (placeholder, file) | copy.md | E5 |
| MK-43 | More than was asked | low | 4 | process.md, last list | process.md | E4 |
| MK-44 | Opening from the feature list | high | 2 form, 4 strength | check-audience; review, step 6 | attention.md | E11 |
| MK-45 | Audience without a source | high | 2 | check-audience | attention.md | E11 |
| MK-46 | Wrong person addressed | high | 2 | check-audience | attention.md | E11 |
| MK-47 | Words nobody types | medium | 2 date, 3 use | check-audience; search again | attention.md | E12 |
| MK-48 | Picture needs its caption | high | 2 form, 4 look | check-audience; review, step 6 | attention.md | E12 |
| MK-49 | Good post over a weak design | high | 4 look | review, before the steps | attention.md | E12 |

## What no control here covers

- Whether a source is right, a consent is genuine, or a licence covers this use.
- What can be seen or heard inside pictures and video.
- Whether the plan is a good idea.
- What somebody publishes without showing it first.
- Law. The rules page gives questions, not answers.

## When a new mistake appears

Write what happened, the exact words, and who noticed. Give it the next number, add an entry, and look for the strongest control that would have caught it. If that is a script rule, add a test with the bad form and a similar good form. Then run the rule on earlier content: if it reports mostly good text, it is too wide.
