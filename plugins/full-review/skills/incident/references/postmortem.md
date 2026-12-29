# Review after an incident

Purpose: change the system. If the result is "be more careful", it failed. Google's advice is that trying to change people's behaviour is [less reliable](https://sre.google/workbook/postmortem-culture/) than changing the system.

## Contents

1. **In one paragraph**: what users could not do, how many, for how long.
2. **Timeline** with one time zone: began · noticed · by whom · each action · relief · really over. The gaps matter most.
3. **Why it happened**, as a chain of conditions, not one "root cause".
4. **Why it wasn't stopped earlier**: review, test, staging, alert, limit. Each barrier that existed and did not work.
5. **What limited the damage**, and was it luck?
6. **Repair** of what was already damaged.
7. **Actions**.

## Three questions that change something

| Question | Weak answer | Useful answer |
| --- | --- | --- |
| Why did it seem right at the time? | "He didn't check" | "Staging has 200 rows; the migration took one second there" |
| Why did we learn about it from a customer? | "Monitoring is bad" | "No check follows the order path; `/health` stayed green" |
| Why did it take 50 minutes? | "Hard problem" | "The previous package had been deleted; it had to be built" |

Ask "how" and "what" more than "why": "why" asks people to defend themselves ([Etsy's facilitation guide](https://extfiles.etsy.com/DebriefingFacilitationGuide.pdf)).

**Good sources disagree here.** Google wants every review of a failure users felt to end in a tracked, high-priority action. Etsy warns that hunting for actions during the meeting stops the learning. What decides: hold the conversation first and choose actions afterwards, by a smaller group; but if users were harmed, at least one action must exist before the review is closed.

## Actions

Strongest first:

1. Make it impossible: constraint, type, permission, removal of the part.
2. Detect it before users: test, check in the pipeline, alert.
3. Shorten it: faster way back, a switch, a practised step.
4. A document or training. Allowed only beside one of the above.

Two or three actions that are done beat twelve that are not. Each has **one** owner, a date and a check that shows it works: *break it on purpose and see the alert*. "Improve" and "make better" can't be checked. Put them where other work lives; `fix-plan` can rank them.

## Example

> **What**: from 14:05 to 14:52 on 3 May, orders failed for all shops with more than 5,000 products (6 of 140). 38 orders were not taken.
>
> **Chain**: a migration added a required column with a default; on large tables it held a lock for 40 minutes. New orders waited until the proxy's 60-second limit.
>
> **Not stopped because**: the review read the C#, not the SQL. Staging had 200 products. The alert watched errors at the application, and these requests ended at the proxy.
>
> **Limited by**: the owner of a shop phoned after 9 minutes. That is luck.
>
> **Repair**: the 38 customers were found in the proxy log and called.
>
> **Actions**: (1) pipeline refuses a migration that takes longer than 10 seconds on a copy with 50,000 products; A., 10 May. (2) Alert on 5xx at the proxy, tried once by stopping the application; B., 6 May.

## Traps

- **One more barrier**: a fix that only blocks this exact chain adds parts that can fail; the same chain rarely returns ([Cook](https://how.complexsystems.fail/)). Prefer removing something.
- **Hindsight**: judging a decision by what became known later. Write what the person could see at that minute.
- **The last person**: whoever ran the command is the end of the chain, not its cause.
- **Correlation**: "it began after the deploy" is a start. Also check traffic, scheduled jobs and providers.
- **An AI did it**: same rule. Ask which permission, missing check or missing separation let one wrong step reach production.
- **Closed too early**: read the review again in a month. Were the actions done, and has the same class of failure come back?

Collected public reviews for practice: [danluu/post-mortems](https://github.com/danluu/post-mortems).
