# CI and the ratchet

## Freeze, then shrink

An old codebase has violations. Fixing all first never happens; ignoring them makes the check useless.

1. Record today's findings in a baseline file and commit it.
2. Fail on anything new.
3. Fail also when the baseline **grows** without an agreed decision.
4. Report entries that are already fixed, so that they get removed. Otherwise the same violation can come back unnoticed. `depmap.mjs` prints them as `FIXED`.
5. Give the list an owner and look at its length once a month. It is a debt number that a manager can read.

Don't spread exceptions as comments in the code: a list in one file is visible, countable and reviewable.

## Pipeline steps

```yaml
# .github/workflows/architecture.yml - pin actions to a commit hash as your other workflows do
name: architecture
on: pull_request
permissions:
  contents: read
jobs:
  check:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
        with: { fetch-depth: 0 }
      - name: Dependency rules
        run: node tools/depmap.mjs . --rules architecture.json --baseline architecture.known
      - name: The baseline may only shrink
        env: { BASE: "origin/${{ github.base_ref }}" }
        run: |
          git rev-parse --verify -q "$BASE" > /dev/null || { echo "base branch not found"; exit 1; }
          added=$(git diff "$BASE"...HEAD -- architecture.known | grep -c '^+[^+]' || true)
          if [ "$added" -gt 0 ]; then echo "$added new accepted violations: needs an owner's decision"; exit 1; fi
      - name: Steps that need a decision
        run: node tools/gate.mjs . --base "origin/${{ github.base_ref }}"
```

`gate.mjs` compares the change with the base branch. It fails on a new deployable (AR-04) or a replaced source file (AR-05) that no **accepted** decision record names, on a touched `frozen` path (AR-41), and on numbers without an origin in records (AR-40). It can't know who accepted a record, so code owners must cover that folder too.

If the pull request is meant to add an accepted exception, the owner decides; the assistant doesn't edit the step to pass (AR-23). A code-owner rule on the rules file, the baseline and the workflow makes that technical: the author can't approve their own exception.

## A planted violation as a permanent test

A check that worked once can go blind after a folder is renamed. Keep a small test that proves it still sees:

```bash
set -euo pipefail
tmp=$(mktemp -d); trap 'rm -rf "$tmp"' EXIT
cp -r web/src web/tsconfig.json web/package.json architecture.web.json "$tmp"/
echo "import '../invoices/invoice-list';" >> "$tmp/src/app/features/orders/order-list.ts"
code=0; node tools/depmap.mjs "$tmp" --rules architecture.web.json > /dev/null || code=$?
if [ "$code" -ne 1 ]; then
  echo "expected a finding (exit 1), got $code: the architecture check is blind or broken"; exit 1
fi
```

Compare with exit code 1 exactly: 2 means bad input, and a script that accepts any failure would pass while the check is broken. Run the check on the unchanged copy too; it must give 0. Use real file names of the project, and a rules file whose paths fit the copied folder.

## The proof that text can't give

The real test of independence is to run the module alone: a CI job that starts it, with only the modules it may depend on, and runs its tests. Shopify's team found that a package without recorded violations could still fail this way, and that it took months for the first one. Do it for a module that is meant to stand alone, not for all.

## Suppressing correctly

An exception needs: the rule, the place, the reason, the owner and the event that ends it ("until the reporting module exists"). Dates alone are ignored; events are noticed.

## When people hate the check

- Too many findings at once: narrow the rules to direction and cycles.
- Findings that are wrong: fix the module map first. Trust is lost quickly.
- Slow: run it as its own job in parallel; reading source takes seconds.
- "It blocks my hotfix": let the owner accept an entry in the baseline, in the same change, visibly.
