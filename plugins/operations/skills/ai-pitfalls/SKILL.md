---
name: ai-pitfalls
description: Load this when AI writes or runs anything for servers, releases, pipelines, backups or monitoring and you doubt a flag, directive or claim, or to turn a mistake into a lasting check. 60 failures with detection and control. Triggers - "is this command real", "AI broke the server", "why did it say deployed", "الأمر ده صح؟", "الـ AI غلط في السيرفر".
---

# AI pitfalls in operations

Reply in the user's language. Lead with the answer and keep it short: this page is a checklist for you, not an outline for the reply.

Sixty ways in which generated operations work looks right and fails, each with a way to notice it and the strongest control available. They came from documented incidents and manuals where a link is given, otherwise from professional judgement.

## Before writing
1. Installed version first (`nginx -v`, `systemctl --version`, `docker version`), then that version's documentation. If you cannot name the page, treat the directive as unknown.
2. Name machine and environment. Is there a yes from the user for *this* action?
3. Read the entries for the job: the table below.

## After writing
- `node "${CLAUDE_PLUGIN_ROOT}/scripts/lint-ops.mjs" <files>`
- The tool's own test: `systemd-analyze verify`, `nginx -t`, `docker compose config --quiet`, `sshd -t`, `actionlint`.
- Read back what is loaded, not what you wrote.

| IDs | About | File |
|---|---|---|
| OP-01 to OP-11 | release, health, return, migrations | [releases](references/releases.md) |
| OP-12 to OP-19 | systemd, Nginx, certificates, disk, rights | [servers](references/servers.md) |
| OP-20 to OP-26, OP-32 to OP-34 | network, settings, readiness, time, updates, jobs | [network and time](references/network-and-time.md) |
| OP-27 to OP-31, OP-35, OP-36, OP-59 | CI/CD, alerts | [pipeline and monitoring](references/pipeline-and-monitoring.md) |
| OP-37 to OP-48 | backup, incident, cost | [data and incidents](references/data-and-incidents.md) |
| OP-49 to OP-58, OP-60 | general habits of AI | [general](references/general.md) |

Which control covers which failure: [coverage](references/coverage.md).

## Turning a mistake into a control
Take the first that is possible:
1. **Impossible**: a right removed, a limit in the unit, a setting that refuses.
2. **Automatic check**: rule, tool test, alert.
3. **Test**: seen red once, then green.
4. **Question in a review**: only with the reason why nothing stronger exists.

Record: what was written, why it looked right, how it broke, control, date. A sentence such as "be careful" is not a control.

## Likely failures in this job
OP-14 invented directives. OP-49 aged knowledge. OP-53 weakening the gate. OP-57 "done" without evidence. OP-60 acting without a yes.

## Prove it
- A new rule: show one bad example that it reports and one good example that it leaves alone.
- A doubtful directive: the page of the right version, or the output of the tool's test.
- A claim: command, output, time.

If the tool is not installed here, say "not tested, run this command", and do not call the file valid.

## Limits
The list is not complete, and no list prevents all errors. The linter reads text: it does not know your provider, other files on the server, or your intention. The scripts help with 35 of the 60 entries; the rest depend on tests and on people reading. Facts with dates were checked in December 2026.
