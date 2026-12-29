# The module map (what this plugin hands over)

For whoever builds or tests next: `backend`, `frontend` and `testing`, or a colleague without any plugin. Save it where the project keeps documents, or give it in the conversation.

```markdown
## Item
module-map
## From
architecture
## To
backend, testing
## Date
2026-05-12
## Relies on
requirements of 2026-05-02; system-design of 2026-05-06; commit 1a2b3c4
## Modules
| Module | Job in one sentence | Path | Owns (tables, facts) | Offers |
| --- | --- | --- | --- | --- |
| Ordering | Takes and tracks orders | src/Shop.Ordering | orders, order_lines | IOrders, OrderPlaced |
## Allowed dependencies
Ordering -> Catalogue (contract only). Everything else is refused. Rules: architecture.json
## Automatic checks
`node tools/depmap.mjs . --rules architecture.json` : exit 0 on 2026-05-12; failed with a planted import, as it should
## Facts
- Orders and their lines change in one transaction (PlaceOrder.cs)
## Assumptions
- Prices are copied at order time. If wrong, Ordering needs a price question to Catalogue
## Not checked
- Reports that read tables directly; behaviour under parallel orders
## Open questions
- Who approves a change to IOrders?
## Files
architecture.json, docs/decisions/0004.md
```

## Rules for filling it in

- **Facts** have a source that the reader can open: file, command output, a person's answer with its date.
- **Assumptions** say what changes when they are wrong.
- **Not checked** is never empty. A map drawn from project files knows nothing about SQL, reflection or production.
- A check that hasn't been seen failing is written as "not proven", not as a check.
- A module without an owner of its data is an open question, not a guess.

If the `approach` plugin is installed, its handoff script can look for missing parts. It can't tell whether a statement is true.

## Receiving

1. Read *Relies on*. If the code or the requirements moved on since then, the handover is old: say so.
2. Test one fact before building on it, the one whose failure would cost most. For structure: "each table has one owner" (search the table name in the whole repository) and "these two things needn't change together" (read the operation that writes them).
3. A false fact goes back to its author, with the evidence. Work that doesn't depend on it can continue; name what waits.
4. Something missing is asked, not completed. An answer that you had to assume moves into your own *Assumptions*.

## When the map comes back

Backend or testing report that a module needs another one's inside, or that an operation spans two. That is a finding about the map, not a request for an exception. Check the invariant first (AR-15), then the contract, then the direction. Change map, rules file and record together, and say who has to read the new version.
