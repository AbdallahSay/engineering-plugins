---
name: release
description: 'Load this before launching a product or deploying a version that matters: decides go or no-go with evidence for each item, prepares the way back, and plans the first day. Triggers: "ready to launch?", "go live", "deploy to production", "rollback plan", "جاهز للإطلاق؟", "هننزل النسخة", "قبل النشر".'
argument-hint: "[version, environment or launch]"
---

# Release: go or no-go

Goal: a decision with evidence, a tested way back, and someone watching. Reply in the user's language. Lead with the answer and keep it short: this page is a checklist for you, not an outline for the reply. This skill prepares and checks. It never deploys, migrates or changes production without an explicit request for that step.

## Procedure

1. **What exactly goes out?** Commit, migrations, settings, infrastructure, and what is live now. Read the project's release documents and installed versions.
2. **Facts.**
   ```
   node "${CLAUDE_PLUGIN_ROOT}/scripts/release-facts.mjs" <repository> --base <live tag or commit>
   node "${CLAUDE_PLUGIN_ROOT}/scripts/change-map.mjs" <repository> --base <live tag or commit>
   ```
   If nobody knows what is live, that is the first finding.
3. **Size it.**

   | Release | Do |
   | --- | --- |
   | Small, reversible, seen before | Items marked ● in `references/go-no-go.md`; ten lines |
   | Migration, new outside service, permission change | The whole list for the areas touched |
   | First launch, or new customers | The whole list, plus `duties` and an installed security review |

4. **Way back**: `references/rollback-and-watch.md`. Which step is the point of no return?
5. **Stack traps**: `references/dotnet-angular.md` for ASP.NET Core, EF Core and Angular.
6. **Decide**, then agree on the first hour and first day: who watches what, and which number means "go back".

## Handover

**Delivers `release-verdict`** to whoever deploys: verdict, version (full commit), conditions with owner and time, rollback with its point of no return. Separate facts with their evidence, assumptions, and not checked. If the rollback was not tried or the live version is unknown, write exactly that; ask, don't fill in. The verdict is advice: it does not authorise the deployment. Save it as `.approach/handoffs/release-verdict.md` only if the project uses that folder or the user agrees.

## Likely failures in this job

- **FR-01** an item ticked because a file exists, not because it was tried.
- **FR-08** evidence from an earlier commit or another environment.
- **FR-12** a setting that exists only on the developer's machine.
- **FR-37** a check that itself touches production, sends email or charges a card.
- **FR-36** items nobody could check, left out of the answer.

Explained in `ai-pitfalls`.

## Output

1. **Go** · **Go if…** (conditions with an owner and a time) · **No-go**. One reason.
2. Table: item · evidence · state (**Yes**, **No**, **Unknown**, **Doesn't apply** with the reason).
3. Order of steps, each with its check and its way back.
4. Watch plan.
5. Risks accepted, and by whom. The assistant does not accept risks for the user.

**Unknown on a ● item is a no-go** until someone answers, or the owner accepts it by name.

## Prove it

- Each **Yes** has a command with its result, a link, or a person who saw it and when.
- The restore and the way back were tried in this quarter, on something like production. Otherwise write "not tried".
- After the release: the running version equals the planned commit on **every** copy, the main user action works from outside, and errors are compared with the hour before.
- If a check fails after release: follow the agreed number, not hope. Go back first, investigate second; see `incident`.
- May not be claimed: "zero risk", "fully tested", "easy to roll back" for a release that drops or rewrites data.
