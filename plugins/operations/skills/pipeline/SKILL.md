---
name: pipeline
description: Load this before writing or changing CI/CD - GitHub Actions workflows, build and release jobs, artifacts, approvals, tokens, runner access to a server - or when a pipeline is red, stuck or green for the wrong reason. Triggers - "GitHub Actions", "CI", "CD", "workflow failed", "pin actions", "اعمل CI", "الـ pipeline واقع", "النشر التلقائي".
---

# Pipeline

A commit becomes one tested package, and that package reaches an environment by a recorded decision. Reply in the user's language; keep code in English. Lead with the answer and keep it short: this page is a checklist for you, not an outline for the reply.

**Rules.** Changing a workflow that can reach production is a change to production: the user's yes to the exact change, and a person's review. Never print secrets. Never remove a check to become green. Do not start, re-run or approve a deployment on your own.

## First
1. Read all workflow files, repository rules and environments that you can see. What do the project's own scripts already do? CI should call them, so that a person can run the same steps.
2. Which plan and visibility does the repository have? Required reviewers and several other protections depend on it ([facts](references/github-actions.md)).
3. Look up current action versions and input names. Never write a SHA from memory: take it from the action's release and check that it belongs to the tag.

## Shape
| Job | May | Must |
|---|---|---|
| check (each pull request) | read code | run without secrets; also for forks |
| build (main branch) | read code, store the package | build once; name with commit; checksum |
| release: test | reach the test environment | same package; check from outside |
| release: production | reach production, one at a time | a person's decision; way back ready |

For a small team this fits in one or two files. Reusable workflows, caches and matrices come when a measured wait or a real repetition asks for them.

## Steps
1. Permissions at the top: `contents: read`. More only for the job that needs it.
2. Time limit on every job; concurrency group for each environment, without cancelling.
3. Third-party code by full SHA, or replaced by a few lines of shell.
4. Entry to the server: [server access](references/server-access.md). Cloud: OpenID Connect.
5. Order of the release itself: `operations:deploy`.
6. A way to release when the CI service is down, written in the runbook and tried once.

## Likely failures
OP-09 two deployments at once. OP-27 action by tag. OP-28 a pipeline that can do everything. OP-29 strangers' text or code. OP-30 green although something failed. OP-31 tested one package, released another.

## Prove it
- `node "${CLAUDE_PLUGIN_ROOT}/scripts/lint-ops.mjs" .github/workflows`, then `actionlint`, and `zizmor` if available. Our linter covers a small part of what they do.
- On a branch: break one test and see red. A gate that was never red is not proven.
- Two quick pushes: the second deployment waits.
- Compare the checksum in the build job with the file on the server.
- The log of one run, searched for a known harmless test value stored as a secret: not visible.

If a check fails, find out why before changing the gate (OP-53). Do not claim that a workflow works because its syntax is valid; name the run that showed it. Not run: say "not checked", and which push would show it.
