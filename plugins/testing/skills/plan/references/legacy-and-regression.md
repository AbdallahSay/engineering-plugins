# Old code and escaped bugs

## A bug reached users

1. **Reproduce it in a test first**, at the lowest level where it really happens, before touching the code. Run it: it must fail with the symptom that the user reported, not with a setup error.
2. **Fix**, run again, see it pass.
3. **Undo the fix once** (reverse only that hunk) and see it fail again. This takes a minute and is the only proof that the test guards the fix.
4. **Ask why no test caught it.** The answer picks the next action:

| Answer | Do |
| --- | --- |
| The case wasn't thought of | Add its neighbours too: same boundary, same state, same dependency failure |
| A test covered it and passed | That test is broken. Repair it; adding another beside it leaves the false one in place |
| The level can't see it (mock, in-memory database, fake sign-in) | Move the check up, and look for other rules tested the same way |
| Test existed but was skipped or not run in CI | Fix the pipeline: `ci` skill |
| A protection was removed in a refactoring | It had no test. Add one that fails without the protection, and list the others that have none |
| Requirement was wrong | Change the requirement, then the test |

5. **Search for the same mistake elsewhere** in the code. Bugs come in families.

Name the test after the behaviour. Put the ticket number in a comment, not in the name.

If you can't reproduce it, say so. Don't ship a guessed fix with a test that never failed for the reported reason; add logging that would show the cause next time.

## Code without tests that must change

Don't cover everything first. Cover the path you are about to change.

1. **Find a seam**: an HTTP endpoint, a message, a command, a public method. For web applications start at HTTP: no refactoring needed, and the test survives the redesign inside.
2. **Record what it does now** with real-looking input, including odd cases found in logs or data. Snapshot tools (Verify for .NET, `toMatchSnapshot`) are right here, with unstable values (dates, IDs) replaced.
3. **Mark it**: `// Records current behaviour on <date>. Not confirmed as correct.` Show surprising results to the owner instead of quietly keeping or quietly fixing them.
4. **Check that the recording is sensitive**: break the code in two or three places and see it fail. An insensitive recording is worse than none.
5. **Refactor** in small steps with the recording green, then change behaviour in a separate commit.
6. **Replace the recording** with tests of intended behaviour for the part you now understand, and delete the rest.

## Traps

- Fixing a bug that you notice while recording: someone may depend on it. Record, report, then change on purpose.
- Changing production code "to make it testable" before anything protects it. Small safe moves only: extract a method, pass a clock, add a constructor parameter with the old default.
- Recording output that contains real customer data. Replace it before it enters the repository.
- Keeping recordings forever. A thousand-line snapshot is approved without reading (TE-09).
