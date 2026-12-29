# Failures in releases (OP-01 to OP-11)

### OP-01 "Deployed" because the command ended without error
**Writes** "Deployed successfully" after `systemctl restart`, `docker compose up -d` or a green job. **Looks right** the exit code was 0. **Breaks** a simple service can count as started before the program fails; the proxy may still reach the old process; one machine may have been missed.
**Detect** read the version address through the public name and compare it with the commit that was sent. **Instead** say "deployed" only after version, health and one real user path were seen from outside.
**Control (2)** `check-url.mjs --expect-version --expect-text`. [One missed server of eight](https://dougseven.com/2014/04/17/knightmare-a-devops-cautionary-tale/) ended a company (retold, not the official report).

### OP-02 A health check that always says healthy
**Writes** `/health` that returns 200 with no checks, or a monitor that accepts any 200. **Looks right** green everywhere. **Breaks** ASP.NET Core with no registered checks reports healthy as soon as it can answer, and Degraded is 200 by default.
**Detect** stop the database in a test environment: does readiness change? **Instead** two addresses: alive (the process answers) and ready (what this server alone needs in order to serve).
**Control (3)** a test that breaks the dependency and expects 503. [Health checks](https://learn.microsoft.com/en-us/aspnet/core/host-and-deploy/health-checks).

### OP-03 A health check that takes the service down
**Writes** one check that covers database, mail and payment, used to restart the process. **Looks right** complete. **Breaks** when a shared part is slow, every server is restarted or removed together, and the restart load makes it worse.
**Detect** ask of each check: would restarting this process repair it? **Instead** restart only on "alive"; take out of traffic on "ready"; send dependency trouble to monitoring. If all servers fail together, keep serving.
**Control (3)** slow dependency in a test: alive stays 200. [AWS on health checks](https://aws.amazon.com/builders-library/implementing-health-checks/).

### OP-04 A rollback that forgets the database
**Writes** "to roll back, start the previous version". **Looks right** true for files. **Breaks** a column was removed or a new format was written, so the old version fails or misreads data.
**Detect** run the previous release against the migrated schema with data the new release wrote. **Instead** expand first, contract in a later release; keep at least one release between them.
**Control (3)** that test before release. [Rollback safety](https://aws.amazon.com/builders-library/ensuring-rollback-safety-during-deployments/).

### OP-05 Floating versions
**Writes** `image: app:latest`, `FROM node`. **Looks right** always up to date. **Breaks** two pulls give two systems, a restart can upgrade, and "back" has no name.
**Detect** `CP_FLOATING_IMAGE`, `DF_FLOATING_BASE`, `SH_FLOATING_IMAGE`. **Instead** own images: version or commit in the tag, never reused, deployed by digest. Base images: a version tag plus a scheduled rebuild for security fixes.
**Control (2)** those rules. [Image tags](https://docs.docker.com/build/building/best-practices/#pin-base-image-versions).

### OP-06 Building on the production server
**Writes** `git pull && npm ci && npm run build` over SSH. **Looks right** few steps. **Breaks** the result is not the one that was tested; the build takes memory from the live site; a failed build leaves half a release.
**Detect** `GH_BUILD_ON_SERVER`; compilers on the server. **Instead** build once in CI, move the finished package, switch in one step.
**Control (2)** the rule; then remove build tools from the server. Professional judgement.

### OP-07 Every release cuts requests
**Writes** `ENTRYPOINT dotnet App.dll`, `npm start`, `KillSignal=SIGKILL` or a stop time of 5 seconds. **Looks right** it stops. **Breaks** the program never receives SIGTERM, or is killed while an order is being written.
**Detect** `DF_SHELL_FORM`, `DF_NPM_START`, `SD_HARD_KILL`, `SD_SHORT_STOP`; send requests during a restart and count failures. **Instead** exec form, and a stop limit longer than the application's own (30 s by default in .NET; Docker allows only 10 s).
**Control (3)** requests in a loop during a release: failures counted and shown. [Host shutdown](https://learn.microsoft.com/en-us/dotnet/core/extensions/generic-host#host-shutdown).

### OP-08 Nobody can say which version is running
**Writes** a release with no version address or label. **Looks right** the pipeline shows a commit. **Breaks** in an incident the first question has no answer, and a partial release stays hidden.
**Detect** ask the running system, not the pipeline. **Instead** commit and build time inside the package, answered at an address that shows nothing else.
**Control (2)** `check-url.mjs --version-path`. Professional judgement.

### OP-09 Two deployments at the same time
**Writes** a deploy job with no concurrency group, or with `cancel-in-progress: true`. **Looks right** fast. **Breaks** steps mix, or the first run is stopped half way through a migration.
**Detect** `GH_PARALLEL_DEPLOY`, `GH_CANCELS_DEPLOY`. **Instead** one group per environment, no cancelling, and a lock on the server for deployments by hand.
**Control (1)** the concurrency group makes it impossible inside GitHub. [Concurrency](https://docs.github.com/en/actions/how-tos/write-workflows/choose-when-workflows-run/control-workflow-concurrency).

### OP-10 Migrations at the wrong moment
**Writes** `Database.Migrate()` at start-up, or migration after the new code is live. **Looks right** automatic. **Breaks** the service account needs rights to change tables; a long migration looks like a failed start and gets killed; new code meets the old schema.
**Detect** search start-up code; list the order of steps. **Instead** a separate step before the switch, with its own account, a time limit and a fresh backup. Mechanics: `database`.
**Control (4)** review question: who runs this, when, and what if it stops half way? A rule cannot see the order across tools. [Applying migrations](https://learn.microsoft.com/en-us/ef/core/managing-schemas/migrations/applying).

### OP-11 Editing on the server
**Writes** `sudo nano` on the live file "just this once". **Looks right** it works at once. **Breaks** the next release silently undoes it, or a rebuilt server lacks it.
**Detect** compare the live files with the repository. **Instead** change the repository and release it. In an emergency: copy the file first, write down the change, bring it back the same day.
**Control (2)** a scheduled comparison (`diff`, `rsync --dry-run --checksum`). Professional judgement.
