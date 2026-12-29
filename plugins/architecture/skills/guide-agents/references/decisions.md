# Decision records

`system-design:design` has the general template. Here: what makes a record useful for code structure and for agents. Formats: [Nygard's original article](https://cognitect.com/blog/2011/11/15/documenting-architecture-decisions), [MADR](https://adr.github.io/madr/).

## When to write one

When the next person would ask "why on earth": a new module or its removal, a dependency direction, a library that shapes code, an exception to a rule, and a **rejected** idea that keeps coming back. Not for things a linter explains.

## A short form that agents can use

```markdown
# 0004 Handlers use the DbContext directly

Status: accepted, 2026-05-12, by the platform team
Applies to: src/Shop.Ordering, src/Shop.Catalogue

## Decision
No repository interfaces and no mediator. A feature is one file with request, validation and handler.

## Why
In 20 merged changes, 17 touched one feature only, and the repository layer added two files to each.

## Rejected
- Repositories "for unit tests": handlers are tested against a real database in a container.
- Mediator: only HTTP calls the handlers today.

## Check
`architecture.json`, rule "Ordering"; test `ArchitectureTests`

## Reopen when
A queue or scheduler calls the same operations.
```

The lines that do the work are *Applies to*, *Check* and *Reopen when*. Without a check, a decision is a wish; without a reopening event, it is either ignored or followed for ever.

## Rules for the assistant

- Read records that apply to the folder **before** proposing structure. If you disagree, say so once, with the reopening event; then follow the record.
- Write new ones as *proposed*. Accepting is up to the owner.
- Never edit an accepted record to fit what you did. Write a new one that replaces it, and link both.
- Don't invent the reasons. "Reason unknown, found in the code on …" is honest and useful.
- Invented numbers in the *Why* are worse than none: count, or leave out.

## Keeping requirements alive in long work (AR-41)

Agreements made in a chat disappear when it gets long or a new session starts. At the moment of agreement, put each into the place that will hold it:

| Agreement | Place |
| --- | --- |
| "Never touch the public API" | `frozen` path in the rules file, plus an inventory test |
| "Only this module" | `gate.mjs --only "src/Ordering/*"` |
| "This may never happen" | `invariants` in the rules file, plus a test |
| "Structure must be so" | Record plus rule |
| "Do this later" | Issue tracker, not a comment in the code |

Before saying "done", read the original request again, line by line, and answer each line: done, not done, changed by agreement.

## Reviewing old records

Once in a while compare each record with the code: still true, replaced, or drifted (see `assess`). A folder of forty records of which ten are false teaches everyone to ignore all forty.
