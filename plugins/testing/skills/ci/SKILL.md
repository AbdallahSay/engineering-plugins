---
name: ci
description: Load before creating or changing a test pipeline, dotnet test or test runner settings, coverage or merge gates, retries, sharding or reports, and when CI is green but should not be. Triggers - "run tests in GitHub Actions", "coverage gate", "required checks", "dotnet test", "اعمل CI", "الـ pipeline", "امنع الدمج لو التيست وقع".
argument-hint: "[workflow, runner setting or gate]"
---

# Test pipelines and gates

Goal: red when something is wrong, green only when the tests really ran. Reply in the user's language. Lead with the answer and keep it short: this page is a checklist for you, not an outline for the reply.

## First

Read all workflow files, reusable actions, test settings, `global.json`, and the list of required checks if you may see it. Find out the installed SDK, runner and test platform. Runner behaviour changed between .NET 9, 10 and 11: read current docs when yours is newer than you know.

Changing branch protection, secrets, workflow permissions or paid runners is the owner's decision. Prepare it, explain it, ask.

## A green run may mean

| It looks green, because | Prevent it with |
| --- | --- |
| No test was found or matched the filter | A minimum number of tests (**TE-44**) |
| All were skipped: database or secret missing | Fail in CI when the setting is missing |
| A failure was ignored: `continue-on-error`, a trailing "or true", only the last command of a pipe | Remove it; `set -o pipefail` (**TE-45**) |
| A retry passed | Fail on flaky, or record with an owner (**TE-30**) |
| The required job was skipped, which counts as success | One final job that checks the results of all others |
| Snapshots were rewritten in CI | Never update in CI (**TE-09**) |
| Old build or server tested | Build in the same job; no reuse of running servers |

Details: `references/dotnet.md` · `references/github-actions.md` · `references/gates.md`.

## Procedure

1. List what must block a merge: build, unit, integration with the real database, component, a few browser journeys, contract check. Everything else reports.
2. Fast and cheap first. Still publish reports when tests fail (`if: always()`).
3. Pin versions: SDK, lock files, container images, actions by commit.
4. Least rights: `permissions: contents: read`. No secrets in jobs that run code from forks.
5. Set time limits, a concurrency rule that cancels old runs, and artifacts with an expiry date.
6. Write the expected number of tests down where it is checked.

## Most likely mistakes here

- **TE-45** making the check green by ignoring its result.
- **TE-47** a coverage percentage as the goal.
- **TE-32** mixing options of VSTest and Microsoft Testing Platform; some are silently ignored.
- **TE-31** invented action names, inputs or switches. Look them up in the action's own repository.
- **TE-43** "CI is fixed", without a link to a run.

## Prove it

Try the gate, don't admire it. On a throwaway branch, one after the other:

1. Break one assertion: the merge must be blocked.
2. Change the filter so that nothing matches: blocked.
3. Remove the database setting: blocked, not skipped.
4. Restore everything: green, with the expected number of tests in the log.

If you may not push, say that the gate is **not tried** and give these four steps. Then compare local and CI reports with `node "${CLAUDE_PLUGIN_ROOT}/scripts/test-report.mjs" <local> <ci>`. Publishing, servers and rollback belong to `operations` when installed.
