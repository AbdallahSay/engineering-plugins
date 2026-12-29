# Complete, and wrong

### FR-22 · The alarm was switched off
`catch { return []; }`, `eslint-disable`, `!`, `as any`, `#pragma warning disable`, `@ts-ignore`. → The build is clean. → The error still happens, now without a trace.
**Detect**: `change-map.mjs` prints SILENCED; for .NET turn on [CA1031](https://learn.microsoft.com/en-us/dotnet/fundamentals/code-analysis/quality-rules/ca1031), for JavaScript `no-empty` and `@typescript-eslint/no-explicit-any`. **Correct**: handle the one expected case, let the rest rise. If a suppression is right, write the reason and the smallest scope.
**Control 2.** Judgement.

### FR-23 · The symptom was fixed
A null check where the null arrives, a longer timeout, a retry, a reload. → The reported case works. → The cause sits one layer lower and hits the next caller.
**Detect**: can the author say **why** the value was null? Does the new test fail on the old commit? **Correct**: reproduce, follow the wrong value back to where it was born, fix there, search for siblings.

```
git worktree add ../old <commit before the fix>
# copy only the new test into ../old and run it: it must fail for the reported reason
```
**Control 3.** Judgement.

### FR-34 · More than was asked
Renames, a new layer, formatting, an extra option, "while I was there". → Each piece looks like an improvement. → The review becomes harder, and unrelated behaviour changes.
**Detect**: for each file in `change-map.mjs`, which sentence of the request needs it? **Correct**: take it out, or put it in its own change; mention the idea in one line.
**Control 4.** No tool knows what was asked. A limit on changed lines in the pipeline helps, but does not decide. Judgement.

### FR-35 · A guess was built in
"Prices include tax", "one owner per shop", "weeks start on Monday". → Reasonable, and nobody said it. → Found when data already depends on it.
**Detect**: ask for the list "what I assumed"; look for constants, defaults and enum values without a source. **Correct**: ask when a wrong guess is dear to undo; otherwise choose, state it in the answer and keep it in one place.
**Control 4.** The missing fact isn't in the repository, so no check can find it. Judgement.

### FR-38 · A second copy was written
`formatPrice`, although `priceText` exists; a second HTTP client; a third date helper. → The new code is tidy. → Later one copy is fixed and the other not.
**Detect**: `change-map.mjs` prints SAME_NAME for equal names. For equal **meaning** search the verbs and types first, and look at how the neighbour screen does it. **Correct**: extend or use the existing one; merge copies only when they change for the same reason.
**Control 2** for equal names. Trend documented by a [vendor study](https://www.gitclear.com/ai_assistant_code_quality_2025_research).

### FR-39 · Invented, or unread
A package, option, flag or method that sounds right. → The name follows the pattern. → It doesn't exist; or somebody registered the invented name; or it exists with a licence or a deprecated API you didn't want.
**Detect**: `release-facts.mjs` lists new packages. Look at the registry page: age, repository, downloads, owner. For a method, open the types of the **installed** version. **Correct**: do without; or choose a known package, pin it, read the licence. Restore locked: `npm ci`, `dotnet restore --locked-mode`.
**Control 1** for methods in compiled languages, **2** for packages. Documented: commercial models invented at least 5.2% of the package names they suggested, open models 21.7%, in one [study](https://arxiv.org/abs/2406.10279); use of deprecated APIs in [another](https://arxiv.org/abs/2406.09834).

### FR-40 · The documents tell another story
README for a feature that was not built; a comment that describes the previous version; an old command. → Well written. → The next person, or the next AI session, believes it.
**Detect**: `repo-health.mjs` for missing files and scripts; follow one guide for real. **Correct**: change the document in the same commit, or delete it. Examples that run as tests don't rot.
**Control 2** for links and commands, **4** for meaning: a sentence can't be compiled. Judgement.
