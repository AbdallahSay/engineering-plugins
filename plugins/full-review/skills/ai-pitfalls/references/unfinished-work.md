# Unfinished work that looks finished

### FR-02 · Written, never connected
A service, a component, a handler and its tests. → Clean code, green tests, long summary. → No route, registration, menu entry or schedule leads to it.
**Detect**: `change-map.mjs` prints UNUSED, TESTS_ONLY, UNREGISTERED, ORPHAN_FILE. Start from the user's click, not from the class. **Correct**: one test through the real entrance, such as a request to the running application.
**Control 2.** Judgement.

### FR-09 · A requirement was lost on the way
Eleven wishes in the first message; nine in the result; the summary lists nine. → The summary matches the code. → Nobody compares it with the first message. Long sessions are summarised, and details go first.
**Detect**: go back to the original words; one row for each wish. **Correct**: write the list to a file at the start, tick with evidence, read the file again before saying "done".
**Control 4.** Nothing stronger exists: only the user's words hold the requirement. Acceptance tests written from the list move most of it to level 3. Judgement.

### FR-10 · One of the places was changed
The field is in the API and the form; not in the import, export, email, second language, seed data or old client. → Everything opened is right. → Two parts of the system now disagree.
**Detect**: `change-map.mjs` lists files that usually change together; `git grep` the neighbour field that already existed: every place that has it needs a decision. **Correct**: a table of places with "changed" or "not needed, because".
**Control 2**, partly: history shows only habits. Judgement.

### FR-11 · Only the happy path
Works with the example data. → The demo is convincing. → No empty list, refusal, slow answer, second click, or wrong tenant.
**Detect**: for each new action ask for the test of refusal and the test of repetition. **Correct**, beside the success test:

```csharp
[Fact]
public async Task Other_tenant_gets_404_and_nothing_changes()
{
    var before = await ReadPrice(itemOfB);
    var r = await clientOfA.PutAsJsonAsync($"/api/items/{itemOfB}", new { price = 1m });
    Assert.Equal(HttpStatusCode.NotFound, r.StatusCode);
    Assert.Equal(before, await ReadPrice(itemOfB));
}
```
Run on 2026-12-28 against a small test API: passes, and fails when the owner check is removed. `ReadPrice` and the two clients are your helpers.
**Control 3.** Documented in general: simple tests of error handling would have prevented most catastrophic failures in one [study](https://www.usenix.org/conference/osdi14/technical-sessions/presentation/yuan).

### FR-12 · It works only with this machine's settings
New `Mail:ApiKey`, set in user secrets or a local `.env`. → Runs here. → Production starts with an empty value and fails on the first email.
**Detect**: `release-facts.mjs`. **Correct**: `ValidateOnStart()` with `[Required]`, as in `dotnet-angular.md` of `release`; the name in the example file and the deployment.
**Control 1** when the process refuses to start; **2** through the script. [Documented](https://learn.microsoft.com/en-us/dotnet/core/extensions/options).

### FR-13 · A placeholder stayed
`// TODO: real check`, `return true;`, `throw new NotImplementedException()`, demo data on a real screen. → It was mentioned once, forty messages ago. → A user reaches it.
**Detect**: `release-facts.mjs` for the marked ones. Unmarked ones, such as a function that always returns success, need reading. **Correct**: finish it, remove the entrance, or fail loudly with a ticket number.
**Control 2** for marked placeholders. Judgement.

### FR-14 · The wrong copy was edited
A change in `dist/`, a generated client, a `.min.js`, an old folder, another worktree, or the deployed file on the server. → The fix is visible at once. → The next build replaces it.
**Detect**: `change-map.mjs` for generated and output paths; `git status` in the repository you mean; is there a second file with the same name? **Correct**: edit the source or the generator, then generate again.
**Control 2.** Generating in the pipeline and failing on a difference is stronger: `npm run generate && git diff --exit-code`. Judgement.

### FR-15 · It works, but it isn't in the commit
A new file is untracked or ignored, a package was installed by hand, a database column was added locally. → Runs perfectly here. → Fails for everyone else.
**Detect**: `git status --short`; `change-map.mjs` counts untracked files; `git check-ignore -v <file>`. **Correct**: build and test from a fresh checkout with a locked install:

```
git worktree add ../check HEAD
cd ../check && npm ci && npm test
```
**Control 2**: any pipeline that starts from a clean checkout. Judgement.
