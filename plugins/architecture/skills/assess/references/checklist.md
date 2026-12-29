# Checklist

Use the questions that fit; skip the rest silently.

## Direction and borders

- Cycles between modules, and which single edge is the cheapest to cut?
- Does the core know web, database or vendor types? In a real core only: a storage module may.
- Who reaches into another module's tables, including raw SQL, views, reports and scripts? Search for table names.
- Undeclared project use in `depmap.mjs` notes: are the drawn layers real?
- Is `Shared` on top in both "used by" and commits?
- Are decisions in the instructions still true in the code? Name each contradiction; ask which one wins.

## Cost of change

- Share of commits that change more than one module, and the pairs behind it.
- Files per typical change, and which of them only pass data on.
- Types with the same fields in a chain. Does any step remove, add or protect something?
- Hot spots: the top five by commits × lines. Read them. Is the size the problem, or the number of reasons to change?

## Connected or only compiled

- Leads for unwired types: registered, mapped, called, or dead?
- Switches that nobody turns on, or that were turned on long ago.
- Two mechanisms for one job: validation, mapping, error shape, HTTP client, date handling. Count uses of each; the smaller one is usually the drift.
- Half-finished migrations: old and new name both in use, `V2`, `New…`, `Legacy…`.

## Rules and data

- Where is each important rule enforced? Look for a second, slightly different copy in the client, a job, an import.
- Operations that save twice, or publish before commit.
- Tenant scope: one mechanism, and required by the type? Name the exceptions.

## The checks themselves

- Do architecture tests select anything (AR-21)? Plant a violation locally, then undo it.
- Is the baseline shorter than half a year ago?
- Comments that switch off import rules.

## Reading the numbers

- Under about 50 commits, coupling numbers are stories, not statistics.
- Squash merges join unrelated work, and one large formatting commit distorts hot spots; the script drops commits with more than 30 files by default.
- High coupling between a contract and its only caller may be right.
- A file with 3,000 lines and two commits in a year is not urgent.
- An interface with one implementation is fine at a slow, paid or replaceable edge, and between modules.

## Reporting drift

For each point: decision (link) → what the code does (file, count) → since when (`git log -S`) → is the code or the decision wrong?

Drift is often information. If ten places broke a rule in six months, the rule may cost more than it gives. Offer both ways out: repair the code, or change the decision. The owner chooses.

## Assessing a change (pull request)

1. New project, package, top-level folder or library: which decision allows it?
2. New dependency edges: compare `depmap.mjs --keys` of the base and the branch.
3. New type or helper: does one exist under another name?
4. Moved endpoints: equal inventory?
5. Baseline, rules or tests changed in the same pull request: why?
6. Is the size right for the request? What was added that nobody asked for?
