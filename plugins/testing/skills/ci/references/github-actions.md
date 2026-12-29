# GitHub Actions for tests

## Skeleton

```yaml
name: tests
on:
  pull_request:
  push: { branches: [main] }
permissions: { contents: read }
concurrency: { group: "tests-${{ github.ref }}", cancel-in-progress: "${{ github.event_name == 'pull_request' }}" }

jobs:
  backend:
    runs-on: ubuntu-24.04
    timeout-minutes: 20
    services:
      sql:
        image: mcr.microsoft.com/mssql/server:2022-CU14-ubuntu-22.04
        env: { ACCEPT_EULA: "Y", MSSQL_SA_PASSWORD: "Only-for-this-job-1" }
        ports: ["1433:1433"]
    steps:
      - uses: actions/checkout@<commit>        # pin to a full commit; add the version as a comment
        with: { persist-credentials: false }
      - uses: actions/setup-dotnet@<commit>
        with: { global-json-file: global.json }
      - run: dotnet restore --locked-mode
      - run: dotnet build -c Release --no-restore
      - run: dotnet test --solution App.slnx -c Release --no-build --report-trx --results-directory results --minimum-expected-tests 120
        env: { TEST_SQL: "Server=localhost;User Id=sa;Password=Only-for-this-job-1;TrustServerCertificate=true" }
      - if: always()
        uses: actions/upload-artifact@<commit>
        with: { name: backend-results, path: results, retention-days: 7, if-no-files-found: error }

  gate:                                        # the only required check
    if: always()
    needs: [backend, frontend, e2e]
    runs-on: ubuntu-24.04
    steps:
      - run: test "$RESULTS" = "success success success"
        env: { RESULTS: "${{ join(needs.*.result, ' ') }}" }
```

This is a pattern, not a tested file: replace names, commits and the number. `frontend` and `e2e` are your own jobs. The password belongs to a database that lives only during the job. Using this image means accepting Microsoft's licence terms.

## Why the `gate` job

GitHub reports a job skipped by its `if:` as **success** for required checks, while a workflow skipped by a path filter leaves the check pending ([docs](https://docs.github.com/en/pull-requests/how-tos/merge-and-close-pull-requests/troubleshooting-required-status-checks)). A job whose dependency failed is skipped too. One job with `if: always()` that demands `success` from every other closes these holes. When a job may be skipped on purpose, accept `skipped` for that job by name, not for all.

## Traps

| Trap | Effect | Do |
| --- | --- | --- |
| Piping the test command into `tee` | The exit code of `tee` may count, depending on the shell | `shell: bash` turns on `pipefail`; otherwise `set -o pipefail` |
| `continue-on-error: true` | Failed step, green job | Remove; for information only, use a separate job that isn't in `needs` |
| `ubuntu-latest` | Changes on a day that you didn't choose | Named version |
| Service "started" | SQL Server isn't ready yet | Wait for a successful query, with a limit |
| `pull_request_target` with a checkout of the pull request | Strangers' code runs with your secrets | `pull_request`; see `app-security:build` |
| Service containers on Windows | [Linux runners only](https://docs.github.com/en/actions/tutorials/use-containerized-services/use-docker-service-containers) | LocalDB on the Windows image, or run these tests on Linux |
| Tests only on Linux, developers on Windows | Skips and path bugs hide on one side | Run system-dependent tests on both and compare the reports: `test-report.mjs linux windows` |
| Cache restored from another lock file | Old packages | Key from the lock file; still run `npm ci` or locked restore |

## Browser tests

Install only the browser that you use: `npx playwright install --with-deps chromium`. Shard with `--shard=1/4`, write `blob` reports, merge them in a last job. Upload traces on failure; a trace contains cookies and page content, so treat it as sensitive in public repositories.
