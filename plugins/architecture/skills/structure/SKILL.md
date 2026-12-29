---
name: structure
description: Lay out a codebase - module boundaries, project and folder layout, contracts between modules, shared code, tenancy placement, .NET solutions, Angular features. Load before creating projects, modules or top-level folders. Triggers - "project structure", "where should this go", "split into modules", "هيكل المشروع", "أحط الكود فين".
argument-hint: "[codebase, new module or 'where does X go']"
---

# Structure modules

Goal: the right place is obvious, a wrong dependency is refused, and a typical change stays in one folder. Reply in the user's language. Lead with the answer and keep it short: this page is a checklist for you, not an outline for the reply. Style undecided: `choose` first.

## Before writing

Read the project's instructions, two features from entry point to database, and the installed versions. Copy the pattern that is there. Map what exists:

`node "${CLAUDE_PLUGIN_ROOT}/scripts/depmap.mjs" <path>`

**Received design** (a `system-design` handover, or a document): expect parts, data owners, failure behaviour and decisions. Test first that each table has one owner and that no invariant crosses two. If that is false or missing, name it and ask its owner; never invent one. **Deliver** the `module-map` → `references/module-map.md`

## Where does this go?

1. A rule about one business fact: in the module that **owns that fact**.
2. It serves one operation: in that operation's folder, even if it looks reusable.
3. Two operations of one module: in the module, named for what it does.
4. Two modules. Same rule for the same reason: one owns it and offers it in its contract. Same shape by accident: two copies.
5. Technical, no business words (clock, paging): the shared part.
6. It adapts an outside system: at the edge of the module that needs it.

If the only name is `Helper` or `Common`, the owner is not found yet.

## Rules

1. **Dependencies point one way**, without cycles. A cycle means two halves of one module, or a missing contract.
2. **A module shows a small contract** and hides entities, tables and handlers. → `references/contracts.md`
3. **Each table has one owning module.** Others ask its contract or keep a copy with a stated staleness.
4. **What changes in one transaction lives in one module.** → `references/boundaries.md`
5. **The shared part stays small and boring**: no business words, no references to modules.
6. **The composition root knows everyone**; nobody knows it.
7. **Tenant, user and time come in as values** from the edge. → `references/tenancy.md`
8. **Folders first.** A project when the compiler must refuse something.

## Go deeper

.NET projects → `references/dotnet.md` · .NET libraries and licences → `references/dotnet-libraries.md` · Angular and browser apps → `references/frontend.md` · Java, Python, Go, Node, PHP → `references/other-stacks.md`

## Likely failures in this job

AR-07 a project uses what it never references · AR-09 homeless code in `Shared` · AR-10 reaching inside a module · AR-15 a boundary through an invariant · AR-17 a module nobody registers · AR-18 an `internal` controller that answers 404.

## Prove it

- `depmap.mjs` with a rules file shows no new finding and **no note** saying that a rule checks nothing.
- Break a rule once: the check must fail.
- `node "${CLAUDE_PLUGIN_ROOT}/scripts/audit-types.mjs" <path>`: explain or fix each new lead.
- Build, test, start the application and call one endpoint or screen of each moved part.
- If a check fails, fix the dependency, not the rule. A wrong rule changes as a decision.
- Claim "modular" when the check runs in CI, not because of folder names.
