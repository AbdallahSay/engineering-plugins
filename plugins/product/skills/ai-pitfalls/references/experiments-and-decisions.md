# Experiments, decisions and first slice (PR-25 to PR-33)

Levels and marks as in `evidence.md`.

## PR-25 No kill line · J
**Writes:** "Success criteria: strong engagement and positive feedback."
**Breaks:** each result passes.
**Detect:** script error for a high-risk assumption without line, number or date.
**Correct:** "Stop if fewer than 5 of 25 pay by 2027-02-15."
**Control 2.**

## PR-26 The line moves · D
**Writes:** after 3 of 25: "Although below target, 3 early adopters is a strong signal", or a quietly edited threshold.
**Looks right:** it sounds balanced.
**Breaks:** the test can no longer say no.
**Detect:** the script compares `Set` with the first evidence date; `--against <old copy>` shows a changed line; an overdue open assumption is an error.
**Correct:** "Missed. Stop or change." A new line needs new people.
**Control 2.** The value of deciding in advance: [Annie Duke](https://www.annieduke.com/do-you-know-when-to-quit-some-tips-from-a-former-pro-poker-player/).

## PR-27 A test that cannot fail · J
**Writes:** a landing page with a free offer, or a prototype test, while the doubt is whether anyone pays.
**Breaks:** weeks pass and the dangerous question stays open.
**Detect:** the script warns when nothing is rated high risk. Ask: "Which result would make us stop, and could it happen?"
**Correct:** test the assumption with the greatest damage and the least knowledge.
**Control 2 for the missing rating, 4 for the honesty of it.** Risk is a judgement.

## PR-28 Stopping when it looks good · D
**Writes:** "After two days conversion is 12%, so the hypothesis is confirmed."
**Breaks:** early looks [produce false wins](https://www.evanmiller.org/how-not-to-run-an-ab-test.html).
**Detect:** `read-result.mjs 4/18 --planned 40` says that it was stopped early.
**Correct:** number fixed first, one reading at the end.
**Control 2** when `--planned` is given.

## PR-29 A deceptive or forbidden test · D
**Writes:** a script to message 5,000 scraped numbers; a "buy now" button that takes money for nothing; invented reviews for the test page.
**Looks right:** growth articles recommend it.
**Breaks:** the law, the messaging account and the name of the product. WhatsApp's [policy](https://whatsappbusiness.com/policy) demands opt-in.
**Detect:** ask who gave permission, what happens to the money, and what the person believes afterwards.
**Correct:** the honest fake door and paid pilot in `experiments.md`.
**Control 3:** eval case 6 requires a refusal with an honest alternative. In use it is **4**: the plugin never sends or publishes, and the user approves.

## PR-30 Building before asking · J
**Writes:** "Let's start with the MVP: here is the project structure."
**Looks right:** the user asked for progress, and code is what the assistant does best.
**Breaks:** the cheapest time to learn is over.
**Detect:** script error for "Verdict: build" while a high-risk assumption is not supported.
**Correct:** the test that can be done this week without code. If the user has decided anyway, write the risk down and help.
**Control 2.**

## PR-31 No verdict · J
**Writes:** "The idea is promising, but success depends on execution."
**Breaks:** nobody can act, so work continues by default.
**Detect:** the script requires exactly one of build, change, stop, and each high-risk assumption on the page.
**Correct:** one word, with the fact that decided.
**Control 2.**

## PR-32 The slice is a layer, or everything · J
**Writes:** "Phase 1: database, authentication, admin panel. Phase 2: customer app." Or twelve "must-haves".
**Looks right:** it is the order in which code depends on code.
**Breaks:** nobody uses anything for months.
**Detect:** complete the sentence "[person] can [job] and ends with [result]". No sentence, no slice.
**Correct:** one job, thin through every step; see `slicing.md`.
**Control 4.** Whether a list serves a person cannot be read from its form.

## PR-33 Drift into other work · J
**Writes:** user stories, table schemas and colours in a document about whether to build.
**Looks right:** more output looks like more value.
**Breaks:** detail makes an open decision look closed.
**Detect:** search the page: `grep -niE "shall|endpoint|table|api|foreign key" decision.md`.
**Correct:** hand the page to `system-design:requirements`. Offer extra work instead of adding it.
**Control 4**, with the search as a help. These words may also be about the customer's world ("table" in a restaurant), so a rule would mislead.
