# Running .NET tests in CI

Checked in December 2026 with SDK 11.0.100, projects targeting .NET 10. ✔ = tried here.

## Two platforms, different switches

| | VSTest mode (old default) | Microsoft Testing Platform (MTP) |
| --- | --- | --- |
| Chosen by | Nothing in `global.json` | `{ "test": { "runner": "Microsoft.Testing.Platform" } }` in `global.json`, SDK 10 or later |
| Projects | Any | All test projects must support it |
| Point to a project | `dotnet test path` | `dotnet test --project path` or `--solution path` |
| TRX report | `--logger trx` | `--report-trx`, needs the package `Microsoft.Testing.Extensions.TrxReport` |
| Zero tests | ✔ **Exit code 0** when a filter matches nothing | ✔ Exit code 8 |
| All skipped | Exit code 0 | ✔ **Exit code 0** |
| Fail on zero | ✔ `-- RunConfiguration.TreatNoTestsAsError=true` | Default; `--minimum-expected-tests <n>` for more |

`xunit.v3` 4.x with plain `dotnet test` on SDK 10 or later stops with an error until the runner is chosen ✔. `xunit` 2.x needs VSTest mode. A solution with both needs a plan, not a mixture (**TE-32**).

In VSTest mode, options such as `--logger` can be silently ignored for MTP projects. Always check that the report file exists.

MTP exit codes worth knowing: 2 tests failed, 5 wrong arguments (for example a missing extension), 8 no tests, 9 fewer than the minimum, 10 a fixture or adapter failed. Never put 2 into `--ignore-exit-code`; 8 only for a project that is empty on purpose.

## Skips in CI

A database test may skip on a laptop. In CI it must fail. With `xunit.v3`, at the start of the test:

```csharp
var sql = Environment.GetEnvironmentVariable("TEST_SQL");
if (string.IsNullOrEmpty(sql) && Environment.GetEnvironmentVariable("CI") is not null)
    throw new InvalidOperationException("TEST_SQL is missing in CI");
Assert.SkipWhen(string.IsNullOrEmpty(sql), "Set TEST_SQL to run this test");
```

Or set `"failSkips": true` in the `xunit.runner.json` used by CI. xUnit 2 can't skip while running: use a custom `Fact` attribute that sets `Skip`, never an early `return` (**TE-12**).

## A good order

```text
dotnet restore --locked-mode          # needs packages.lock.json; an unknown or changed package fails here
dotnet build -c Release --no-restore  # warnings from analyzers as errors
dotnet test --solution App.slnx -c Release --no-build --minimum-expected-tests 120
dotnet ef migrations has-pending-model-changes
```

- `--no-build` with another configuration than the build finds nothing or old code. Use the same `-c`.
- Several test projects that write to one results folder can overwrite each other. Use a separate folder or file name for each.
- Collect coverage once, in one job. Exclude generated code and migrations, and name the exclusions.

Pages: [dotnet test with MTP](https://learn.microsoft.com/en-us/dotnet/core/tools/dotnet-test-mtp) · [exit codes and troubleshooting](https://learn.microsoft.com/en-us/dotnet/core/testing/microsoft-testing-platform-troubleshooting) · [both modes](https://learn.microsoft.com/en-us/dotnet/core/testing/unit-testing-with-dotnet-test)
