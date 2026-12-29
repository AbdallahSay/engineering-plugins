---
name: backup
description: Load this before setting up, changing or trusting backups of a running system, before a risky change, and before any restore. What to save, where, how long, with which key, and a restore drill with measured time. Triggers - "backup", "restore", "disaster recovery", "3-2-1", "snapshot", "اعمل نسخة احتياطية", "رجّع الداتا", "لو السيرفر ضاع".
---

# Backup

The aim is a restore; the backup is only its first half. Reply in the user's language. Lead with the answer and keep it short: this page is a checklist for you, not an outline for the reply.

**Rules.** A restore, a deletion of old copies or a change of retention needs the user's yes to that action and that target. Never restore over live data as a first step. Before any deletion, show the list. Never print keys or passwords.

**Boundary.** How to dump, copy or restore one particular database engine belongs to `database`. This skill owns the whole: which parts, where, how long, who notices, and whether the *application* works afterwards.

## First
1. Read existing jobs, timers and storage rules. Which backups are said to exist, and when was one last restored?
2. List what an empty server needs to become this one: database, uploads, encryption keys, settings, certificates or the way to get them, scheduled jobs, DNS records, the installation script.
3. Ask the user two things only they can decide: how many hours of data may be lost, and how long may the system be away? Offer choices with their price. Do not guess.

## Steps
1. Plan by part: [plan](references/plan.md).
2. At least one copy away from the server, with another account, that the server cannot delete.
3. The key outside the server, in two places.
4. Job with a timer, failure visible, sign of life after success (`operations:monitor`).
5. Drill on a separate machine, with the clock running: [drill](references/drill.md). Record in [the drill sheet](../../assets/restore-drill.md).
6. Drill again after a major version change, a new kind of file storage, a new key, and at least every quarter.

## Likely failures
OP-37 something is missing. OP-38 fails in silence. OP-39 never restored. OP-40 all copies die together. OP-41 key lost with the server. OP-42 restore over good data.

## Prove it
- A manifest written by the job, checked: `node "${CLAUDE_PLUGIN_ROOT}/scripts/check-backups.mjs" manifest.json` ([example](../../assets/backup-manifest.example.json)). It believes the manifest; it opens no backup.
- A drill: the application starts from restored parts only, a known record and a known upload open, a user signs in. Minutes and age of the data are written down.
- From the server's account, try to delete a *test* object in the outside storage: refused.
- Skip one run in the test setup: the alert arrives.

If the drill fails, that is the most important finding of the day: tell the user plainly that at this moment there is no proven backup, and what is at risk. Never write "backups are working" on the strength of files, sizes or green jobs. Say "last restored on <date>, <minutes>, <parts>", or "never restored".
