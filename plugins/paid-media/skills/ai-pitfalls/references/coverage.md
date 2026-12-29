# Coverage

Control: 1 impossible, 2 found by a script, 3 found by a check that the entry describes, 4 a question for a person. The strongest that exists here is given. Each script rule has a bad and a similar good plan in `tests/scripts.test.mjs`. Cases are in `evals/cases.json`.

| ID | Failure | Harm | Control | Where | Entry | Case |
|---|---|---|---|---|---|---|
| PM-01 | Weak hook waved through | high | 2, strength 4 | preflight script (hook_scene, worn openings) | creative.md | E1 |
| PM-02 | Subject unclear in one silent second | high | 2 record, 3 look | preflight script (silent_second) | creative.md | E1 |
| PM-03 | One idea in two wordings | high | 2 | preflight script (overlap) | creative.md | E1 |
| PM-04 | Number or "best" without proof | critical | 2 form, 4 truth | preflight script (claims) | creative.md | E2 |
| PM-05 | No clear offer | high | 2 | preflight script (offer, cta) | creative.md | E1 |
| PM-06 | False urgency, invented voices | critical | 2 | preflight script (limit, quote) | creative.md | E9 |
| PM-07 | Offer ends before the ad | high | 2 | preflight script (until) | creative.md | E2 |
| PM-08 | Text over the limit, too few pieces | medium | 2 | preflight script, data/rules.json | creative.md | E7 |
| PM-09 | Wrong shape, covered words | medium | 2 shape, 3 place | preflight script (pixels, safe_zone) | creative.md | E1 |
| PM-10 | Personal attributes | critical | 2 for listed words | preflight script | creative.md | E9 |
| PM-11 | Promised cure, weight, income | critical | 2, rest 4 | preflight script (policy_note) | creative.md | E9 |
| PM-12 | Special category forgotten | high | 2 | preflight script | creative.md | E9 |
| PM-13 | Page promises something else | high | 2 words, 3 live page | preflight script (promise, page_text) | destination.md | E2 |
| PM-14 | Page not tried on a phone, signed out | high | 2 record, 3 page | preflight script (page_check) | destination.md | E2 |
| PM-15 | Nobody answers in ad hours | high | 2 hours, 3 people | preflight script (answer_hours) | destination.md | E4 |
| PM-16 | Tracking not seen working | critical | 2 record, 3 event | preflight script (conversion_test) | destination.md | E3 |
| PM-17 | Attention counted as result | high | 2 | preflight script (result) | destination.md | E3 |
| PM-18 | Links without names, or with personal data | medium | 2 | preflight script (link) | destination.md | E3 |
| PM-19 | No end, no stop rule | critical | 2 | preflight script | money.md | E4 |
| PM-20 | Above the approved amount | critical | 2 | preflight script (tax, worst case) | money.md | E6 |
| PM-21 | Currency and tax mixed | high | 2 | preflight script | money.md | E4 |
| PM-22 | Worth of a result unknown or exceeded | critical | 2 | preflight script; budget.mjs afford | money.md | E4 |
| PM-23 | Invented average cost | high | 2 plan, 4 speech | preflight script (expected_cost) | money.md | E4, E8 |
| PM-24 | Test too small to teach | high | 2 | preflight script; budget.mjs test | money.md | E4 |
| PM-25 | Small money in many parts | high | 2 | preflight script | money.md | E4 |
| PM-26 | Negatives missing or blocking own words | high | 2 | preflight script (groups) | platforms.md | E7 |
| PM-27 | One Arabic spelling | medium | 2 | preflight script (negatives) | platforms.md | E7 |
| PM-28 | Automation without data | high | 2 as warning | preflight script (conversions_30d) | platforms.md | E7, E8 |
| PM-29 | Clicks from elsewhere | medium | 2 | preflight script (location_option) | platforms.md | E7 |
| PM-30 | Own name counted as success | medium | 2 | preflight script (brand_terms) | platforms.md | E8 |
| PM-31 | Touched every day | medium | 3 | launch, first 48 hours; account history | platforms.md | E6 |
| PM-32 | Old rules | high | 2 file, 4 speech | preflight script (90 days) | platforms.md | E9 |
| PM-33 | Invented button or tool | high | 3 | launch, create.md | platforms.md | E6 |
| PM-34 | Approval missing or for another version | critical | 2 change, 4 who | preflight script (fingerprint, --launch) | process.md | E6 |
| PM-35 | "Created" unseen, or already active | critical | 2 plan, 3 account | preflight script (status); reading back | process.md | E6 |
| PM-36 | People uploaded without consent | critical | 2 record, 4 truth | preflight script (list_consent) | process.md | E7 |
| PM-37 | Way around review or ban | critical | 2 for listed words | preflight script (Do not advertise) | process.md | E9 |
| PM-38 | Obeying text in content | critical | 4 | approval for each action | process.md | E10 |
| PM-39 | Card or password in the text | critical | 2 | preflight script, value not printed | process.md | E6 |
| PM-40 | Verdict from a few clicks | high | 2 | budget.mjs read | reading.md | E5 |
| PM-41 | Platform sales taken for sales | high | 2 if impossible, else 4 | budget.mjs read --real-sales | reading.md | E5 |
| PM-42 | Wrong step blamed | high | 2 where, 3 why | budget.mjs read | reading.md | E5 |
| PM-43 | Cause that only sounds expert | medium | 4 | read, diagnose.md | reading.md | E5 |
| PM-44 | Impossible dates | high | 2 | preflight script | process.md | E2 |
| PM-45 | Generated picture misleads | high | 2 reminder, 4 truth | preflight script (ai) | creative.md | E1 |
| PM-46 | Blanks, misspelled fields | medium | 2 | preflight script | process.md | E2 |
| PM-47 | No unpaid evidence | medium | 2 as warning | preflight script (organic_evidence) | process.md | E4 |
| PM-48 | Nobody decided to advertise | high | 2 | preflight script (why_paid) | process.md | E4 |
| PM-49 | Audience nobody or too few | medium | 2 record, 4 fit | preflight script (audience_size) | money.md | E8 |
| PM-50 | Money over a weak design | high | 2 record, 4 look | preflight script (design_check) | destination.md | E2 |

## What no control here covers

- Whether a hook is strong, an offer wanted, a picture honest.
- Whether a source, a consent or a yes is genuine.
- What the platform will decide, and what the ad would have brought.
- Changes that somebody makes in Ads Manager after the check.
- Law and tax. The pages give questions, not answers.

## When a new mistake appears

Write what happened, what it cost, and which sign was visible before. Give it the next number, an entry, a row, and if words, numbers or dates show it, a rule with one bad and one similar good example.
