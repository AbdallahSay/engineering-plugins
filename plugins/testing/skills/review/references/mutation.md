# Reverse checks and mutation testing

A mutation tool changes the code (`>=` to `>`, a call removed) and runs the tests. A change that no test notices "survives". This measures checking; coverage measures only running.

## By hand

For most changes, five minutes by hand beat a tool: plant 3 to 6 plausible defects, one at a time. Work on committed or copied files, never on someone's uncommitted work. Confirm afterwards that the code is unchanged.

## Stryker.NET (5.2, tried in December 2026)

```bash
dotnet tool install dotnet-stryker        # local tool, recorded in the manifest; ask before adding
dotnet stryker --project Domain.csproj --since:main
```

- With `xunit.v3` 4 it ran using `--test-runner mtp`, which was marked as preview. The default runner is VSTest.
- Default thresholds are high 80, low 60, **break 0**: without `--break-at`, a bad score never fails the build. In our trial `--break-at 90` with a score of 75% gave exit code 2.
- In that trial the code said `quantity >= 10`, and the tests used 1 and 20. The mutant `>` survived. The value 10 is what kills it. That is the typical, useful finding.

## StrykerJS (10.x)

The Vitest runner supports no browser mode and only the threads pool ([docs](https://stryker-mutator.io/docs/stryker-js/vitest-runner/)). The Angular guide covered Karma and Jest only when we checked. For Angular's Vitest builder, test plain TypeScript rules in a separate configuration, or do reverse checks by hand.

## Where it pays

| Worth it | Not worth it |
| --- | --- |
| Prices, taxes, permissions, state rules, parsing | Mapping, logging, start-up code, screens |
| Code that matters much | Prototype |
| Fast unit tests | Suites that need a database for each run: hours |

Google shows mutants [only for changed, covered lines during review](https://arxiv.org/abs/2102.11378), a few at a time. Before filtering, its developers judged 85% of reported mutants useless. The largest gains came from not mutating logging, time-outs and configuration flags. Copy this: changed files only, exclude those, look at survivors one by one.

## Reading survivors

1. **Missing case**: add the test. Usually a boundary, an error branch or an ignored field.
2. **Weak assertion**: strengthen the existing test, don't add another.
3. **Equivalent**: the change makes no difference to anyone. Note it; don't bend the code for the score.
4. **Dead code**: nothing depends on it. Propose its removal, separately.

SQLite's authors use the same reasoning: a branch that can be changed without any visible effect is [either untested or unnecessary](https://www.sqlite.org/testing.html).

Don't chase 100%, and don't let an AI "kill mutants" without the requirement: it will write tests that confirm the current code (**TE-01**).
