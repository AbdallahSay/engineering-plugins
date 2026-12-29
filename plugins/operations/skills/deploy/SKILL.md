---
name: deploy
description: Load this before releasing to any environment, planning a rollback, ordering migrations, choosing where to host, or saying "it is deployed". Repeatable release with checks and a way back, for one or a few servers. Triggers - "deploy", "release to production", "rollback", "zero downtime", "ارفع على السيرفر", "انشر النسخة", "رجّع النسخة القديمة".
---

# Deploy

Move one tested package to one named environment, see from outside that it works, and be able to return. Reply in the user's language; keep commands and names in English. Lead with the answer and keep it short: this page is a checklist for you, not an outline for the reply.

**Rules.** Production is touched only after the user's yes to this exact action and this exact target. Before it, read first and state the effect and the way back. Never print secrets. Never weaken a firewall, certificate check or access rule to get through. At every moment be able to say which version runs and how to return.

## First
1. Read the project's instructions, existing scripts, workflow and server files. The project's own way wins; point out where it is dangerous.
2. Learn the installed versions, what else runs on the machine, and what runs now: ask the running system, not the pipeline.
3. Look up current documentation for anything newer than your knowledge.

## What arrives
- `release-verdict` (from `full-review`): version, conditions, rollback. **Test first:** is the version in the verdict the package you hold? If not, stop.
- `schema` (from `database`): migration order, rollback, isolation needs. **Test first:** does the version that runs now work with the migrated schema?
- Something missing, or no such plugin installed? Ask the user for that part. Never fill it with a guess.

## Steps
1. Write the plan with [the checklist](../../assets/release-checklist.md): target, version, order, time, way back, and what cannot be undone.
2. Choose the reference: [one server](references/one-server.md), [containers](references/containers.md), [managed platform or own server](references/managed-platforms.md), [database order](references/database-order.md).
3. Release to a test environment with the same script. Go back there once, too.
4. Show the plan and wait for the yes.
5. Backup, migration, new version, readiness, switch, look from outside. Stop at the first failed step and return; do not improvise forward unless returning would lose data.
6. Watch for as long as your slowest usual fault needs to appear: at least 15 minutes, and through the next scheduled job.

## Likely failures
OP-01 finished command taken for a finished release. OP-04 rollback without the database. OP-07 requests cut. OP-10 migration at the wrong moment. OP-22 uploads or keys lost with the old release. OP-60 no yes.

## What leaves
`released-facts` for `marketing`, `outreach`, `customer-success` and `business`: **Version**, **Address**, **What works now**, **What is not available**, **Checked from outside** (time, from where, result). Keep facts, assumptions and "not checked" apart. Nothing is announced before the outside check.

## Prove it
- `node "${CLAUDE_PLUGIN_ROOT}/scripts/check-url.mjs" https://shop.example.com --expect-text "Shop" --version-path /version --expect-version <commit>`: no problem. Ask before the first request to an address the user did not name.
- One real path by hand or test: sign in, read, write.
- Requests in a loop during the switch: number of failures.
- The previous version is still there, and the command to return was run once in the test environment.

If a check fails: return first, explain later (`operations:incident` when users are affected). Do not claim "zero downtime" without the count, or "can be rolled back" without having done it with this schema.
