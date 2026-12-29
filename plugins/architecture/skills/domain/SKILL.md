---
name: domain
description: Model business rules in code - where a rule lives, entity or value object, aggregate size, states and transitions, domain events, errors, and when a plain script is better. Triggers - "domain model", "DDD", "aggregate", "where does this rule belong", "state machine in code", "business rules are everywhere", "الرول دي تتحط فين", "نمذجة الدومين".
argument-hint: "[the rule, entity or process]"
---

# Model the domain

Goal: each business rule has one home where breaking it is hard, and code without rules stays plain. Reply in the user's language; use the business's own words, translated once and written in a short glossary if the code is in another language. Lead with the answer and keep it short: this page is a checklist for you, not an outline for the reply. Tables, keys and indexes: `database`.

## Before writing

Read how the project expresses rules today, the entity in question, **every place that writes it** (search assignments and SQL), and the database constraints. Extend that style. Ask the owner about a rule you would otherwise guess: rounding, time zone, what "active" means, who may undo.

## Procedure

1. **Write the invariants** as sentences: "A booking never overlaps another in the same room." For each: the data it needs, who may break it, what happens then.
2. **Put each rule at the strongest place that can hold it.** → `references/decisions.md`

   | Rule | Home |
   | --- | --- |
   | Shape of one value (currency, range, format) | Value type that can't be created wrong |
   | Within one object and its parts | Method on that object; no public setters |
   | Unique, exists, not overlapping | Database constraint **and** a friendly check before |
   | Across objects of one module | One operation in one transaction, with a lock or version |
   | Across modules | Contract, or a process with states |
   | Policy that changes by customer or date | Data plus one function that reads it |

3. **Choose the weight.** No interacting rules: handler plus constraints. Some: methods on entities. Many states or money: aggregate with an explicit transition table.
4. **Name operations by intent**: `Cancel(reason, now)`, not `SetStatus(5)`.
5. **Pass time, user and tenant in** as arguments. No clock or database call inside the model.
6. **Expected refusals are results; broken assumptions are exceptions.** Follow the project's existing choice.
7. **Look for the rule's old copies** and remove them, or list them for the owner.

A full bad-to-good example with tests: `references/worked-example.md`.

## Likely failures in this job

AR-44 ceremony without rules, or one huge aggregate · AR-27 a second copy of an existing rule or type · AR-40 a guessed business rule stated as fact · AR-46 an event that is lost or fires before commit · AR-28 a changed result hidden in the refactoring.

## Prove it

- One test per invariant that tries to break it through the public operation, and one through a second route (import, admin screen, job) if it exists.
- For "unique" and "not overlapping": two parallel attempts against the real database engine; exactly one wins.
- Search shows no remaining write that goes around the operation. Name any that must stay.
- When a check fails, fix the rule's home, not the test. Don't say that a rule "is enforced" when only the screen checks it.
