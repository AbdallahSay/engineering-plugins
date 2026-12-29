# Recipes

Judgement from common practice. Every step ends with a build and tests, and can be released.

## Extract a module from a monolith (same deployable)

1. List its operations, tables and callers: `depmap.mjs`, plus a text search for the table names. SQL and reports don't show in the graph.
2. Move files into the module's folder, without edits. Commit.
3. Write the contract from what callers **really** use.
4. Switch callers one by one to the contract. Baseline the rest.
5. Make the inside `internal`, or move it to its own project. The compiler lists what you missed.
6. Move its tables to its own schema, only if needed, as a separate release: `database` skill.
7. Add the rule, plant a violation, remove the baseline entries.

Stop after step 4 if the contract needs most of the module's operations: the line is wrong. For each violation ask whether the code is wrong, or the rule.

The work may stop half-way for a year, so choose an order whose half-finished state is useful: ownership of folders first when many people collide; one small, truly clean module first when nobody believes in it yet.

## Break up a god class

1. Group its methods by the fields they use, and by who asks for changes. Groups that share no fields are separate classes already.
2. Take out the group that changes most. Move whole methods; the old class forwards to the new one.
3. Move callers, then delete the forwarding methods. A class that only forwards is unfinished work.
4. Leave the remainder when it stops hurting. Ten classes of one method each are not better.

Don't cut by technical kind (`OrderValidator`, `OrderCalculator`, `OrderPersister`): one change then edits all three.

## Undo a wrong abstraction

Shared code that has grown flags and branches for its callers ([Metz](https://sandimetz.com/blog/2016/1/20/the-wrong-abstraction)):

1. Copy it back into each caller.
2. In each copy, delete the branches that this caller never takes.
3. Look again. Extract only what is still the same, for the same reason.

## Change hundreds of places

1. Prove the new form on three different places by hand; then write the script.
2. Forbid new uses of the old form **first**, or the work never ends.
3. Split by owner, so that each part is reviewed, released and undone alone. [Google's chapter](https://abseil.io/resources/swe-book/html/ch22.html) suggests automation from about 500 edits.
4. Know which tests failed before. Areas that nobody dares to touch need tests first.
5. Delete the old form in the last part (AR-26).

## Remove a mediator, repository or mapper

Only with the owner's agreement; a working convention is worth something.

1. Pick one feature that is changed often. Convert it completely.
2. List what the pipeline did for everyone: validation, logging, transaction, authorisation. Give each a visible new place **before** the first handler leaves. A lost authorisation step is the worst outcome of this recipe.
3. Compare the endpoint inventory and the error responses.
4. Convert the rest only while touching it, with a counter in CI (number of `IRequestHandler<`) that may only fall.
5. Decide an end: a date for the last ones, or accept both styles in writing.

## Split one `DbContext`

1. Group entities by owning module; list navigations that cross groups.
2. Replace a crossing navigation by its ID; replace joins by the owner's contract, or a read model.
3. Create the second context with its own schema and history table. In the first context, stop mapping the moved entities **without** letting its migration drop the tables: check the generated `Up()` for `DropTable`, and empty it deliberately if the table stays.
4. Find operations that saved both in one call. Each now needs a decision (AR-14).
5. Verify on a copy of real data, not only on an empty database.

## Move a folder-by-type front end to features

1. Take one route. Move its components, services and tests into `features/<name>` with the editor's move, so that imports follow.
2. What only this route uses goes along. What others use stays until a second user is confirmed.
3. Load the route lazily, and compare the build's chunk list.
4. Add the import rule for finished features only. Repeat with the next route that is being changed anyway.

## Replace a shared library or framework version

1. Read the official migration guide between the two **installed** versions, not a summary.
2. Search the code for every used entry point; that list is the scope.
3. Wrap it, if there are many callers and two versions must live side by side; otherwise go direct.
4. Upgrade alone: no features, no formatting.
5. Check behaviour that has no compile error: serialisation, defaults, time zones, logging.

## Bring rules home

Same rule in three places (screen, API, job): write a table of cases, run it against all three, show the differences to the owner, let them choose. Then one home, three callers. The differences are usually real bugs that someone has learned to live with.
