---
name: health-check
description: 'Load this to judge a whole repository or an inherited project rather than one change: what is fragile, what is missing, what to do first. Triggers: "health check", "audit this project", "technical debt", "can we take over this code?", "افحص المشروع كله", "حالة المشروع ايه؟".'
argument-hint: "[repository]"
---

# Project health

Goal: tell the owner in one page whether the project can be changed safely, and the three to seven things to do first. Reply in the user's language. Lead with the answer and keep it short: this page is a checklist for you, not an outline for the reply. For one change use `review`; for a launch use `release`.

## Procedure

1. **Purpose and stakes.** What does it do, for whom, what would a day of downtime cost, who works on it? Read README, project rules and decision records.
2. **Facts.** `node "${CLAUDE_PLUGIN_ROOT}/scripts/repo-health.mjs" <repository>`
   Hotspots, knowledge held by one person, versions, weak pipeline steps, documents that point to nothing.
3. **Can it be built and run by a stranger?** Follow the README exactly, in a separate folder. Read any script before running it. This one test tells more than any metric.
4. **Follow one important action** through all layers, and one failure of it.
5. **Read the hotspots**: the few files that are large and change often. Not everything.
6. **Sample each area** with the questions in `references/inspection.md`. Use an installed specialist skill where the risk is highest, one or two, and say what it costs.
7. **Rank by consequence**, not by ugliness. Old code that never changes and works is not a problem.

## Likely failures in this job

- **FR-26** a verdict from file names and a few samples. Say how much you read.
- **FR-28** calling a version old or nonexistent from memory: check the support page.
- **FR-29** forty findings of equal weight.
- **FR-34** recommending a rewrite, a new framework or a new structure when a test and a constraint would do.
- **FR-40** believing the documents instead of the code.

Explained in `ai-pitfalls`.

## Output

1. **State**: Safe to build on · Safe with repairs first · Stop and stabilise. Two sentences of reason.
2. A small table: area · state · the fact behind it · how it was checked.
3. **First actions**, three to seven: what, why now, rough size, how to know it is done. Hand them to `fix-plan`.
4. What is good and must survive.
5. What was not looked at, and questions for the owner.

Give no score out of 100. It hides the one thing that matters behind an average.

## Prove it

- Build, start and test results come from commands run now. If something could not run, that is itself a finding.
- Each problem names a file, a command output or a missing thing that was searched for, with the search.
- Churn and author figures are leads: a renamed file, a squashed history or one person with two addresses bends them.
- Read-only. Change nothing in the project; do repairs as separate, agreed work.
- May not be claimed: "no security problems", "well tested" from a file count, "nobody uses this" without a search and a question.
