# GitHub Actions: facts and a frame

Checked in December 2026. These change often; look again before relying on a limit.

## Facts that surprise
- **Permissions.** As soon as `permissions` names one scope, all unnamed ones are none. Without it, the repository's default applies, which can be write.
- **Concurrency.** In a group one run works and one waits; a third replaces the waiting one. That is right for deployments if every commit contains the earlier ones. `queue: max` lets more wait and cannot be combined with cancelling ([control concurrency](https://docs.github.com/en/actions/how-tos/write-workflows/choose-when-workflows-run/control-workflow-concurrency)).
- **Approvals.** Required reviewers and wait timers on environments exist for public repositories on every plan; for private ones it depends on the plan ([environments](https://docs.github.com/en/actions/reference/workflows-and-actions/deployments-and-environments)). Without them, start production by hand with `workflow_dispatch` and limit who may push.
- **Shell.** Without `shell:`, Linux steps run with `bash -e`, not with `pipefail`. `shell: bash` adds it.
- **Job time.** Up to 6 hours on GitHub's runners ([limits](https://docs.github.com/en/actions/reference/limits)). Set `timeout-minutes` to about three times the usual duration.
- **Schedules.** Can start late or be dropped at busy times, worst at the full hour. They run on the default branch, and in public repositories stop after 60 days without activity. A backup must not depend on one alone.
- **Forks.** `pull_request` from a fork has no secrets and a read-only token. `pull_request_target` has both, and since December 2025 always uses the workflow of the default branch; checking out the stranger's code there is still dangerous.
- **OpenID Connect.** The cloud side must check audience and subject. Repositories created after 15 July 2026 use a subject with numeric owner and repository IDs: copy the real one from a run, not from an old article ([reference](https://docs.github.com/en/actions/reference/security/oidc)).
- **Artifacts.** Kept 90 days by default. The package that runs in production, and the one before it, need a longer home: a registry or release storage.
- **Masking.** Only the exact secret text is hidden, not its base64 form or parts of a JSON value.

## Frame
`FULL_SHA` stands for the 40 characters you look up; the file does not run until you replace them.
```yaml
name: release
on:
  push:
    branches: [main]
  workflow_dispatch:
permissions:
  contents: read
defaults:
  run:
    shell: bash
jobs:
  build:
    runs-on: ubuntu-24.04
    timeout-minutes: 15
    outputs:
      sha256: ${{ steps.pack.outputs.sha256 }}
    steps:
      - uses: actions/checkout@FULL_SHA # version
        with:
          persist-credentials: false
      - uses: actions/setup-dotnet@FULL_SHA # version
        with:
          global-json-file: global.json
      - run: dotnet test -c Release
      - id: pack
        run: |
          dotnet publish src/Shop.Api -c Release -o out
          tar -czf shop.tgz -C out .
          echo "sha256=$(sha256sum shop.tgz | cut -d' ' -f1)" >> "$GITHUB_OUTPUT"
      - uses: actions/upload-artifact@FULL_SHA # version
        with:
          name: shop
          path: shop.tgz
          if-no-files-found: error
  production:
    needs: build
    if: github.event_name == 'workflow_dispatch'
    runs-on: ubuntu-24.04
    timeout-minutes: 15
    environment: production
    concurrency:
      group: production
      cancel-in-progress: false
    steps:
      - uses: actions/download-artifact@FULL_SHA # version
        with:
          name: shop
      - env:
          EXPECTED: ${{ needs.build.outputs.sha256 }}
          DEPLOY_KEY: ${{ secrets.DEPLOY_KEY }}
          KNOWN_HOST: ${{ vars.KNOWN_HOST }}
        run: |
          echo "$EXPECTED  shop.tgz" | sha256sum --check
          install -m 700 -d ~/.ssh
          (umask 077; printf '%s\n' "$DEPLOY_KEY" > ~/.ssh/id_deploy)
          printf '%s\n' "$KNOWN_HOST" > ~/.ssh/known_hosts
          ssh -i ~/.ssh/id_deploy deploy@shop.example.com "release $GITHUB_SHA $EXPECTED" < shop.tgz
```
Here a start by hand builds again and releases that build; the push run only checks. To release exactly an earlier package, take it from a registry by version. What `release` does on the server: [server access](server-access.md).

## When it is red
1. Read the first error, not the last.
2. Same commit red and green without a change? Unstable test or outside service. Note it and repair; a re-run is not a repair.
3. Red here, green on your machine: time zone, language, upper and lower case in file names, clean install from the lock file, missing secret in a fork.
4. Red after an image change: `ubuntu-latest` moves to a new version. A named version gives you the date.

## Updating actions
A bot proposes updates of the SHA together with the version comment. Wait some days after a release before merging, as most planted versions are found quickly. Then read what changed for actions that see secrets. The wait is professional judgement.

## Not needed at first
Self-hosted runners (never for public repositories: a pull request could run code on them), signed provenance (in private repositories it depends on the plan), many environments, automatic production release on every commit. The last is good once outside checks and return work without a person.
