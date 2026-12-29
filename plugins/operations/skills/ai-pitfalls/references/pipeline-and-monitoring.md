# Failures in pipelines and monitoring (OP-27 to OP-31, OP-35, OP-36, OP-59)

### OP-27 Actions by tag
**Writes** `uses: someone/deploy@v2`. **Looks right** the documentation shows it. **Breaks** whoever controls the repository can move the tag; your secrets run with the new code. It happened to a widely used action in 2025.
**Detect** `GH_UNPINNED`. **Instead** full commit SHA with the version in a comment, updated by a bot after a waiting time. Fewer actions: a few lines of shell often do.
**Control (1)** repository or organisation setting that requires SHA pinning. [CISA alert](https://www.cisa.gov/news-events/alerts/2025/03/18/supply-chain-compromise-third-party-tj-actionschanged-files-cve-2025-30066-and-reviewdogaction), [secure use](https://docs.github.com/en/actions/reference/security/secure-use).

### OP-28 The pipeline can do everything
**Writes** no `permissions`, `write-all`, or a cloud key stored for years. **Looks right** no errors. **Breaks** one bad dependency in a build can change code or production.
**Detect** `GH_PERMISSIONS`, `GH_WRITE_ALL`, `GH_LONG_LIVED_KEY`. **Instead** `permissions: contents: read` at the top, more for one job; OpenID Connect; a deploy account that can do one thing.
**Control (1)** repository default set to read-only. [OpenID Connect](https://docs.github.com/en/actions/concepts/security/openid-connect).

### OP-29 Strangers' code or text in a trusted run
**Writes** `pull_request_target` with a checkout of the pull request, or a title inside `run:`. **Looks right** the preview works. **Breaks** a pull request title becomes a command that has your secrets.
**Detect** `GH_TARGET`, `GH_RUNS_STRANGER_CODE`, `GH_INJECTION`. **Instead** `pull_request` without secrets; values through `env` and quoted.
**Control (2)** the rules. [Script injection](https://docs.github.com/en/actions/concepts/security/script-injections).

### OP-30 Green although something failed
**Writes** `|| true`, `continue-on-error`, `test | tee log`, scripts without `set -e`, no time limit. **Looks right** the check is green. **Breaks** the failure is published.
**Detect** `GH_FAILURE_HIDDEN`, `GH_TEE_HIDES_FAILURE`, `GH_NO_TIMEOUT`, `SH_NO_ERREXIT`. **Instead** `shell: bash` (adds pipefail), `set -euo pipefail`, a limit on every job.
**Control (3)** break one test on a branch and see red. [Shell behaviour](https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax#jobsjob_idstepsshell).

### OP-31 Tested one package, released another
**Writes** a build in the test job and a second build in the deploy job. **Looks right** same commit. **Breaks** dependencies, clocks and settings differ; nobody tested the released files.
**Detect** more than one build or publish command between commit and production. **Instead** build once, store with a checksum, move the same package through staging to production; settings come from the environment.
**Control (2)** compare the checksum before the switch. Professional judgement.

### OP-35 The monitor lives on the server it watches
**Writes** a script on the server that mails when the site is down. **Looks right** it tested fine. **Breaks** when the server, its network or its mail is down there is silence, and silence looks good.
**Detect** where does the check run, and which way does the alert travel? **Instead** at least one check from another provider, plus a sign of life for jobs. The alert must not need the broken system.
**Control (3)** stop the site in an agreed test and time the alert's arrival. Professional judgement; compare the 2021 loss of internal tools at [Meta](https://engineering.fb.com/2021/10/05/networking-traffic/outage-details/).

### OP-36 Alerts nobody acts on
**Writes** CPU over 80%, every error, to a shared mailbox. **Looks right** thorough. **Breaks** people learn to ignore it; the true one is among them. Before Knight Capital's loss, 97 mails had pointed at the fault.
**Detect** for each alert of the last month: what did someone do? **Instead** wake a person only for harm to users now or a certain wall ahead (disk, certificate). The rest goes to a weekly list. Every alert names a person and a first step.
**Control (4)** monthly review: delete or repair what led to no action. Usefulness is a human judgement. [Alerting philosophy](https://docs.google.com/document/d/199PqyG3UsyXlwieHaqbGiWVa8eMWi8zzAn0YfcApr8Q/).

### OP-59 Percentages on tiny traffic
**Writes** "alert at 1% errors" for a site with ten requests an hour. **Looks right** copied from a large company. **Breaks** one failure is 10%, so either constant alarms or a rule nobody trusts; at night no requests means no alert at all.
**Detect** requests per window times the limit: under one event? **Instead** regular test requests from outside, counts ("3 failures in 10 minutes"), longer windows, and an alert when expected traffic is absent.
**Control (4)** review with real traffic numbers, which an alert file does not contain. [Low traffic](https://sre.google/workbook/alerting-on-slos/#low-traffic-services-and-error-budget-alerting).
