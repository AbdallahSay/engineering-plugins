# Failures in backups, incidents and cost (OP-37 to OP-48)

### OP-37 The backup lacks something
**Writes** a database dump. **Looks right** the data is there. **Breaks** uploads, encryption keys, settings, logins or the container's own data are not. `pg_dump` covers one database, not the roles.
**Detect** `CP_DB_NO_VOLUME`; `check-backups.mjs`. **Instead** list what a new empty server needs to become this one, and back up that list.
**Control (3)** restore on an empty machine using only the backup. [pg_dump](https://www.postgresql.org/docs/current/app-pgdump.html).

### OP-38 The backup fails in silence
**Writes** `pg_dump | gzip > file` in cron. **Looks right** a file appears every night. **Breaks** without `pipefail` a failed dump leaves a tiny valid file. GitLab found in 2017 that its dumps had been failing and the warning mails were rejected.
**Detect** `SH_PIPE_HIDES_FAILURE`; age and size in `check-backups.mjs`. **Instead** `pipefail`, a sign of life only after success, comparison with the usual size.
**Control (2)** those checks. [GitLab 2017](https://about.gitlab.com/blog/postmortem-of-database-outage-of-january-31/).

### OP-39 Backups never restored
**Writes** "backups are in place". **Looks right** files, green jobs. **Breaks** wrong version, missing key, or a restore that takes 18 hours. Checks of the file (`RESTORE VERIFYONLY`, `restic check`) do not prove that the application works.
**Detect** date and duration of the last restore. **Instead** restore on a schedule on a separate machine, start the application, open real records, write down the minutes.
**Control (3)** the drill; `check-backups.mjs` watches its date. [Data integrity](https://sre.google/sre-book/data-integrity/).

### OP-40 All copies die together
**Writes** backups on the same disk, in the same account, with a key that may delete. **Looks right** two copies. **Breaks** a dead disk, a closed account or an intruder on the server removes both.
**Detect** `check-backups.mjs`; ask what the server's key may delete. **Instead** one copy with another provider or account, append-only or locked for a period; clean up from elsewhere.
**Control (1)** storage that refuses deletion. [Object Lock](https://docs.aws.amazon.com/AmazonS3/latest/userguide/object-lock.html).

### OP-41 The key is inside the burning house
**Writes** encrypted backups with the password in a file on the server. **Looks right** encrypted. **Breaks** when the server is lost, so is the key, and the data cannot be read by anyone.
**Detect** `key_kept_outside_server` in the manifest; run the drill without touching the old server. **Instead** key in a password manager and one offline copy; two people know where.
**Control (3)** drill from a clean machine. [restic](https://restic.readthedocs.io/en/stable/030_preparing_a_new_repo.html).

### OP-42 Restoring over the good data
**Writes** `restore` into the live database during an incident. **Looks right** it is the repair. **Breaks** hours of new data vanish, along with the evidence.
**Detect** the target name is the live one. **Instead** keep a copy of the current state, restore beside it, compare, then move only what is missing.
**Control (4)** the user's yes with target, age of the backup and what is lost. Only the owner can weigh that. Professional judgement.

### OP-43 Explaining before stabilising
**Writes** a long theory while users wait, and holds on to the first idea. **Looks right** thorough. **Breaks** the outage lasts longer. Cloudflare's first theory in November 2025 was an attack; it was its own file.
**Detect** time since start without a stabilising step. **Instead** ask what changed, go back to the last good state if that is safe, then explain. State what would prove the theory wrong.
**Control (4)** the clock in the incident timeline; whether a theory delays help is a human judgement. [Cloudflare](https://blog.cloudflare.com/18-november-2025-outage/).

### OP-44 Destroying the evidence
**Writes** restart, `docker compose up --force-recreate`, log cleaning as the first step. **Looks right** often helps. **Breaks** logs in the container are gone and the fault returns unexplained.
**Detect** is there a saved copy? **Instead** one minute first: time, version, last 500 log lines, processes, disk, memory. Skip it if harm is growing by the second.
**Control (4)** first lines of the runbook. A tool cannot judge urgency. Professional judgement.

### OP-45 A destructive command without a look
**Writes** `docker system prune -a --volumes`, `rm -rf "$DIR/"`, `down -v`. **Looks right** cleaning. **Breaks** an unattached volume was the database; an empty variable names another folder.
**Detect** `SH_DELETE_VOLUMES`, `SH_RM_VARIABLE`. **Instead** list first, show size and age, move aside, delete later; `${DIR:?}`.
**Control (4)** the user's yes to the shown list, besides the rules. [docker system prune](https://docs.docker.com/reference/cli/docker/system/prune/).

### OP-46 The right command on the wrong machine
**Writes** a command without looking where it runs. **Looks right** the window seemed to be staging. **Breaks** GitLab removed the data of its primary database in the belief that it was the secondary.
**Detect** host name and environment in the same output as the command. **Instead** state target first; different prompt colour, account and key for production.
**Control (1)** no production rights in the everyday account. [GitLab 2017](https://about.gitlab.com/blog/postmortem-of-database-outage-of-january-31/).

### OP-47 Invented numbers
**Writes** "handles 1,000 users", "about 20 dollars", "99.9%". **Looks right** precise. **Breaks** decisions stand on nothing; prices and free limits change every few months.
**Detect** every number needs a source: measured, provider's page with date, or assumption. **Instead** measure on this system, open the price page now, give ranges.
**Control (4)** review question "where does this number come from?". No tool knows. Professional judgement.

### OP-48 Growing before measuring
**Writes** Kubernetes, replicas, a cache and queues for a hundred customers. **Looks right** professional. **Breaks** more parts to patch, pay and understand, while the slow query stays slow.
**Detect** which measured limit does this remove? **Instead** find the limit, repair it, then a larger server, then a second one.
**Control (4)** the measured limit in writing; a tool cannot weigh need against effort. Professional judgement; design belongs to `system-design`.
