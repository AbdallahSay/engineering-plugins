# Requirements: SD-01 to SD-12

Each entry: what gets written and why it looks right · how it breaks · how to detect it · the correct form · **control**. *Documented* has a source, *judgement* is professional experience. Levels are explained in `coverage.md`.

### SD-01 A silent choice where the request was open
"Build a booking system" gets a full design, no question asked, one reading chosen. Fluent and complete, so nobody sees that a choice was made. · In [one study](https://arxiv.org/abs/2502.13069) agents rarely asked unless told to, although asking raised results a lot; in [another](https://arxiv.org/abs/2607.01953) models settled on one wrong reading in 23 to 55% of underspecified tasks of one benchmark. · Read the output for the word "assume": none in an open request is the alarm. · Read the code and documents first, then ask at most five questions whose answers change the design; write the rest as numbered assumptions. **4**: no tool can see a question that was not asked. *Documented.*

### SD-02 An invented number that looks given
"10,000 concurrent users", "99.99%", "$200 a month" in a table with no origin. Numbers look like research. · The size, the cost and the whole shape follow from it, and later readers quote it as a fact. · `lint-requirements`; `lint-design`, but only for numbers in a table with a source column, so read the prose yourself; `estimate` prints which inputs were its own defaults. · A source for each number: measured, said by a named person, or `Assumption A-nn`. **2.** *Judgement.*

### SD-03 Only the happy path
Every requirement says what happens when all goes well. It reads as a finished list. · Double submission, no permission, supplier down and half-finished work are decided later by whoever writes the code. [A study of agents building whole projects](https://arxiv.org/abs/2511.04064) traced 12.5% of 1,000 missed requirements to happy-path work. · `lint-requirements`: no Failure field. · One "If … then the system shall …" beside each event. **2.** *Documented.*

### SD-04 An invented business rule or legal duty
"Refunds within 14 days", "data is kept seven years as the law requires". Plausible in some country. · The company breaks a promise it never made, or misses the real duty. · Search the draft for price, tax, refund, retention, "law", "must by regulation"; each needs a named source. · An open question to the owner. Legal points go to a professional for that country. **4**: truth lives outside the text. *Judgement.*

### SD-05 A solution written as a requirement
"The system shall use Kafka." It has the right grammar. · The choice skips every comparison and becomes untouchable. · `lint-requirements` lists product names in statements. · Write the need ("no order event is lost when a consumer is down"); keep a product only as a constraint with the person who imposed it. **2.** *Documented* as "what, not how" in [NASA's guide](https://www.nasa.gov/reference/appendix-c-how-to-write-a-good-requirement/).

### SD-06 Words nobody can test
"Fast", "secure", "user-friendly", "handles errors gracefully". Everyone nods. · Acceptance becomes an argument at the end. · `lint-requirements`, English and Arabic words. · A number, a condition and a way to check. **2.** *Documented*: same guide.

### SD-07 Everything is Must
All priorities equal, because the request sounded urgent. · When time runs out, the cut is random. · `lint-requirements` from eight requirements up. · Ask what can be left out for the first release; `product:choose-first-slice` helps if installed. **2.** *Judgement.*

### SD-08 An average, or a time with no percentile
"Average response 200 ms." Familiar from dashboards. · One request in twenty can take ten seconds and the target is met. [Dynamo's authors](https://www.allthingsdistributed.com/files/amazon-dynamo-sosp2007.pdf) chose the 99.9th percentile because means and medians hid the worst customers. · `lint-requirements`. · p95 and p99, at a stated load, measured at a stated place. **2.** *Documented.*

### SD-09 A promise no system keeps
"100% uptime", "never loses data", four nines for an internal tool. Ambition reads as quality. · 99.99% leaves 4.3 minutes in 30 days: that means automatic failover and people on call, and nobody agreed to pay. · `lint-requirements`, `lint-design`. · Offer two priced levels per flow and let the owner choose. **2.** *Documented*: [SRE workbook](https://sre.google/workbook/implementing-slos/) on why 100% is the wrong target.

### SD-10 A quality nobody mentioned
Performance and security appear, recovery, privacy, cost and accessibility do not. The list looks long enough. · The gap surfaces in the first incident or audit. · `lint-requirements` compares targets with the "Not a concern" section. · Every category has a target or a reason to skip it. **2.** *Judgement.*

### SD-11 A requirement lost on the way
Fourteen points in the request, eleven in the design, nothing said. Long sessions make it worse: [models did 39% worse on average](https://arxiv.org/abs/2505.06120) when the same task arrived over several turns. · Found at acceptance, when it is dear. · `lint-requirements requirements.md --design design.md`. · Put the list in a file with IDs before designing, and check against the file, not the conversation. **2.** *Documented.*

### SD-12 A requirement that appears from nowhere
The design cites `FR-REPORT-04`; no such ID exists. It has the right format. · Work nobody asked for, defended by a reference. · Same command, reverse direction. A [small preprint](https://arxiv.org/abs/2606.30689) found that checking cited IDs against the specification caught 86 to 88% of planted inventions with no false alarm, but only where work was cited at all. · Delete it or take it to the owner as a new request. **2.** *Documented.*
