# Claim to evidence

| Claim | Not enough | Enough |
| --- | --- | --- |
| "It builds" | It built on this machine earlier | Clean build from the committed state: `git status` empty, locked restore (`npm ci`, `dotnet restore --locked-mode`), then build |
| "Tests pass" | Exit code 0 | Output with counts: ran, failed, **skipped**, and the new tests by name |
| "Bug fixed" | The code looks right now | The original steps fail on the old commit and succeed on the new one; a test keeps it so |
| "Endpoint added" | Handler exists | A real request to the running app: status, body, and the refusal for no session |
| "Screen added" | Component compiles | Reached by clicking from the start page, with data, with none, and with an error |
| "Saved" | 200 returned | Read it back in a new request, or look at the row |
| "Works for all tenants" | One tenant tried | Two tenants, and one asking for the other's record |
| "Migration works" | Runs on an empty database | Runs on a copy with realistic rows; the old version still works after it; time noted |
| "Backwards compatible" | No compile errors | The previous client's request against the new server |
| "Handles errors" | There is a `catch` | The error was caused, the user saw a useful message, and the log has the cause |
| "Faster" | Feels faster | Same data, same machine, several runs before and after, with the numbers |
| "Works in production mode" | `ng serve` or `dotnet run` | The published build with production settings |
| "Deployed" | Pipeline is green | The running version reports the expected commit |
| "Backup works" | The job succeeded | A restore, opened by the application |
| "Documented" | Text was added | Someone follows it on a clean machine |
| "Removed everywhere" | The main file is clean | `git grep` over the whole repository, including config, tests, docs, templates and other languages |
| "No impact" | Nobody complained | The list of callers and readers, checked |

## Green for the wrong reason

- **The exit code came from another command.** In `npm test | tee log.txt` a plain shell returns the code of `tee`. In GitHub Actions the default shell on Linux is `bash -e` **without** `pipefail`; writing `shell: bash` turns it on ([documentation](https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax)).
- **Nothing ran.** With the VSTest runner, a `dotnet test --filter` that matches nothing prints a notice and exits 0 (observed with SDK 11.0.101). Add `-- RunConfiguration.TreatNoTestsAsError=true` and it exits 1. Microsoft.Testing.Platform exits 8 ([codes](https://learn.microsoft.com/en-us/dotnet/core/testing/microsoft-testing-platform-troubleshooting)).
- **The job was skipped.** On GitHub a job skipped by an `if:` reports success and satisfies a required check; a job that depends on a failed one is skipped too. A whole workflow skipped by a path filter stays pending instead ([documentation](https://docs.github.com/en/pull-requests/collaborating-with-pull-requests/collaborating-on-repositories-with-code-quality-features/troubleshooting-required-status-checks)).
- **It passed on a retry.** Playwright reports such a test as flaky, and fails the run for it only with [`failOnFlakyTests`](https://playwright.dev/docs/api/class-testconfig#test-config-fail-on-flaky-tests), since 1.52.
- **An older build was tested.** `--no-build`, a running dev server, a cached container layer, a service worker. Change a visible string and look for it.
- **It ran on another commit.** Compare the commit in the log with `git rev-parse HEAD`.

One required job that cannot be skipped closes the third hole:

```yaml
  gate:
    if: ${{ always() }}
    needs: [build, test, e2e]
    runs-on: ubuntu-latest
    steps:
      - if: ${{ contains(needs.*.result, 'failure') || contains(needs.*.result, 'cancelled') || contains(needs.*.result, 'skipped') }}
        run: exit 1
```

Make `gate` the required check. If a job may be skipped on purpose, remove `skipped` and name that job in a comment.

## Quick breaks to test the tests

Return the opposite of the condition; delete the new line; swap `>` and `>=`; remove the tenant filter; return an empty list; throw at the start. One of these should turn a test red. If all stay green, the tests cover execution, not behaviour. [Mutation testing](https://stryker-mutator.io/) automates this for C#, JavaScript and Scala.
