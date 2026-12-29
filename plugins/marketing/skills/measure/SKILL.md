---
name: measure
description: Load this before making campaign links, choosing what to measure, reading results of posts, ads or launches, or writing a marketing report. Separates what happened from why. Triggers - "UTM", "campaign link", "which channel worked", "marketing report", "النتايج إيه", "الحملة جابت كام", "لينك تتبع".
argument-hint: "[results, report or links] [goal and period]"
---

# Links and results

Goal: one decision from true numbers. Reply in the user's language. Lead with the answer and keep it short: this page is a checklist for you, not an outline for the reply.

## Before anything

Read the plan: what was the goal, and what number stood beside it before? Read the names already used for campaigns. The project's rules win.

**Handover in: `page-map`** from `seo`: addresses, purpose of each page, indexing, structured data, languages. Test first: open the address the campaign will use. Does it answer directly, without a redirect that drops the campaign values? If the map has no page for this promise, ask; do not send people to the home page by default. Without that plugin, ask for the address and open it.

**Handover in: `blog-results`** from `blog`: period, numbers and where read, what worked and how sure, questions people asked, next change. Test first: were there enough visits for the conclusion?

**Handover in: `ad-results`** from `paid-media`: account and period, spent and results, what was tested, what we learned and how sure, stopped or kept, next test. Test first: compare its results with the user's own orders for the same days. If they differ, report both.

## Steps

1. **Links**: `node "${CLAUDE_PLUGIN_ROOT}/scripts/utm.mjs" build --url <address> --source instagram --medium social --campaign <name>`. Then `check <folder>` over everything that will be published. Names: `references/links.md`.
2. **Try each link** and see the visit arrive before publishing.
3. **Collect** at fixed times: day 1, 7, 14. Write where each number came from and when.
4. **Compare** with the goal and with an ordinary week.
5. **Report** on one page: `references/report.md`.
6. **Decide**: continue, change, stop. Name what would change your mind.

**Free path:** the platform's own statistics, the site's server log or a free analytics account, and one question to each customer: "How did you hear about us?"

Connected analytics tools: read only. See `connectors.md` in `calendar`.

## Likely failures here

- MK-30 views and likes reported as success
- MK-22 one source with three names
- MK-24 an email or phone number inside a link
- MK-31 a conclusion from a handful of results
- MK-02 a number completed or rounded to look better
- MK-39 "it worked" without looking

## Prove it

- Each number has a place, a period and a time of reading.
- `utm.mjs check` ran: give its last line.
- Missing data is written "not measured". Zero and unknown are different.
- "After the campaign" is not "because of it". Say what else changed.
- If two sources disagree, show both and the reason you know, or "reason unknown".
