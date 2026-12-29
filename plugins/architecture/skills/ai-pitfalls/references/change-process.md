# Changing existing code (AR-26 to AR-35)

### AR-26 Half a migration
**Typical:** a new way is added, some callers move, the old way stays. **Looks right:** all tests pass. **Breaks:** two sources of truth; the next assistant copies the wrong one. **Detect:** count uses of the old name; look for `V2`, `New`, `Legacy`. **Correct:** move all callers in this task, or record the remainder with a counter.
**Control (2).** CI counter that may only fall: `test "$(git grep -c 'OldName' -- src | awk -F: '{s+=$NF} END {print s+0}')" -le 12`. **Judgement**

### AR-27 A second copy beside the existing one
**Typical:** a new `Slugify`, `PagedResult<T>` or error type, although one exists under another folder. **Looks right:** neat and local. **Breaks:** the copies drift; bugs are fixed once. **Detect:** `audit-types.mjs --only AR-27`; before writing, search for the behaviour (`normalize`, `replace(`), not only the name. **Correct:** use or extend the existing one; keep copies only when they answer to different reasons.
**Control (2).** Script rules `SAME_NAME` and `SAME_HELPER`. They miss copies with different names; a clone detector such as jscpd finds more. **Documented:** in [a study of pull requests](https://arxiv.org/abs/2601.21276) (reuse measured in one repository) agents repeated existing code more than people did, and reviewers didn't object

### AR-28 Changed behaviour inside a refactoring
**Typical:** while extracting a method, a null check, rounding or sort order "improves". **Looks right:** cleaner. **Breaks:** a caller relied on it, and the commit says "refactor". **Detect:** characterisation tests recorded on the old version. **Correct:** separate commits; ask before changing a strange result.
**Control (3).** Those tests, committed before the change (`evolve/references/techniques.md`). **Judgement**

### AR-29 The wrong copy edited
**Typical:** an edit in `dist/`, generated clients, an old folder or a second checkout. **Looks right:** the text was found and changed. **Breaks:** the next build overwrites it, or nothing changes at all. **Detect:** `git status` doesn't show the file, or its header says "generated". **Correct:** change the source or the generator; confirm that the running application comes from this folder.
**Control (1).** Permission rules that deny edits, such as `Edit(dist/**)`, and the generated folders in `.gitignore`. **Judgement**

### AR-30 Tests bent to fit
**Typical:** after a move, failing tests are deleted, skipped or given the new output as "expected". **Looks right:** green. **Breaks:** the proof that nothing changed is gone. **Detect:** `git diff origin/main -- '*Tests*' '*.spec.ts' | grep -E '^\-.*(\[Fact|\[Theory|it\(|Assert|expect\()|^\+.*(Skip|\.skip|xit\()'`. **Correct:** change only names and set-up; each changed expectation needs its reason.
**Control (2).** That command as a CI step that asks for review, and the test count before and after. **Judgement**

### AR-31 An error hidden to get a green build
**Typical:** `!`, `as any`, `#pragma warning disable`, an empty `catch` after moving code. **Looks right:** the build passes. **Breaks:** the mistake appears later, somewhere else. **Detect:** search the diff for these. **Correct:** follow the error to the missing reference, registration or null.
**Control (2).** `TreatWarningsAsErrors` with nullable enabled; `@typescript-eslint/no-explicit-any` and `@typescript-eslint/no-non-null-assertion`. **Judgement**

### AR-32 A rename that breaks strings
**Typical:** rename or move a class whose full name is stored in messages, job queues, type discriminators, configuration or reflection. **Looks right:** the compiler is satisfied. **Breaks:** messages from yesterday can't be read; settings fall back to defaults. **Detect:** search the old name as **text**, in all file types and in stored data. **Correct:** give stored types fixed names, independent of the class.

```csharp
[Fact]
public void Stored_names_never_change() => Assert.Equal(
    """{"$type":"order-placed","OrderId":7}""",
    JsonSerializer.Serialize<IntegrationEvent>(new OrderPlaced(7)));
```

with `[JsonPolymorphic]` and `[JsonDerivedType(typeof(OrderPlaced), "order-placed")]` on the base type.
**Control (3).** That test, with one literal per stored type. **Tested**

### AR-33 A move that drops a table
**Typical:** an entity moves to another `DbContext`, schema or name, and the generated migration is accepted unread. **Looks right:** tools made it. **Breaks:** `DropTable` followed by `CreateTable` loses the data. **Detect:** `dotnet ef migrations has-pending-model-changes`; search new migrations for `DropTable` and `DropColumn`. **Correct:** rename, or stop mapping without dropping; `database` skill.
**Control (2).** CI: `git diff --name-only --diff-filter=A origin/main -- '*Migrations*' | xargs -r grep -lE 'Drop(Table|Column)'` must be empty, or approved. `Down()` methods match too: read the hit. **Judgement**

### AR-34 More than was asked
**Typical:** a fix that also reformats, upgrades packages and "improves" neighbours. **Looks right:** helpful. **Breaks:** the review misses the one risky line. **Detect:** `git diff --stat` against the request. **Correct:** take the extras out; offer them as a list.
**Control (2).** `gate.mjs --only "src/Ordering/*"` reports `OUTSIDE`, once somebody states the area. Extras inside the area: "which sentence of the request needs this?" **Tested**

### AR-35 "Done", without a run
**Typical:** "all tests pass" after the last edit was not followed by a test run, or with a filter that matched none. **Looks right:** confident wording. **Breaks:** trust, then production. **Detect:** the output must be newer than the last edit and show a test count above zero. **Correct:** run, quote the result line, name what wasn't run.
**Control (2).** A `Stop` hook or CI job that runs build, tests and `depmap.mjs`; see `guide-agents/references/instructions.md`. **Judgement**
