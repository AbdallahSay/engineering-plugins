---
name: enforce
description: Turn architecture rules into automatic checks - dependency rules, module boundaries, architecture tests in .NET, ESLint, Sheriff or dependency-cruiser in TypeScript, baselines for old violations, CI. Triggers - "enforce module boundaries", "architecture tests", "ArchUnit", "circular dependency", "منع الاعتماد بين الموديولز", "اختبارات معمارية".
argument-hint: "[rule or codebase]"
---

# Enforce the rules

Goal: a wrong dependency fails before review, and the check itself is proven to work. Reply in the user's language. Lead with the answer and keep it short: this page is a checklist for you, not an outline for the reply.

## Before writing

Read the decision records and existing checks; extend those instead of adding a second tool. Check installed versions, and the tool's current documentation if it is newer than you know. See the real graph first:

`node "${CLAUDE_PLUGIN_ROOT}/scripts/depmap.mjs" <path>`

## Procedure

1. **Write three to seven rules as sentences**, each with its reason: "Ordering must not use Billing's internals, because Billing will be replaced." A rule without a reason is deleted by the next person in a hurry.
2. **Use the strongest mechanism that is cheap:**

   | Order | Mechanism | Example |
   | --- | --- | --- |
   | 1 | The compiler refuses | `internal`, no project reference, transitive references off, Go `internal/`, `exports` in `package.json` |
   | 2 | A rule file or linter in CI | `depmap.mjs --rules`, ESLint, Sheriff, dependency-cruiser |
   | 3 | An architecture test | ArchUnitNET, ArchUnit, Spring Modulith |
   | 4 | A review question | "Which module owns this rule?" |

3. **Start with direction and cycles**, then private parts, then packages. → `references/rules-file.md`
4. **Freeze old violations** in a baseline and fail only on new ones. The list may only get shorter. → `references/ci-and-ratchet.md`
5. **Plant a violation** for every rule. If the check stays green, the rule checks nothing. This is the most common defect of architecture tests, not a formality.
6. **Run it where work happens**: one local command, the same in CI, named in the project's instructions. → `guide-agents`

Details: .NET → `references/dotnet-tests.md` · TypeScript and Angular → `references/typescript.md`

## Likely failures in this job

AR-21 a rule that selects nothing and passes · AR-22 a linter that can't resolve aliases · AR-23 a rule or baseline loosened to get green · AR-24 a dependency that compiled code doesn't show · AR-25 a check switched off in a comment.

## Prove it

- Show both outputs for each rule: failing with the planted violation, passing after removing it.
- The tool's output names a plausible number of modules and files. Zero, or far fewer than exist, means wrong paths.
- CI fails on a branch with a violation. If you couldn't run CI, say so.
- When a check fails, fix the dependency. Changing the rule needs its reason in the decision record and the owner's agreement.
- Don't claim that boundaries are "guaranteed": reflection, SQL, HTTP, configuration and dependency injection are outside every tool here.
