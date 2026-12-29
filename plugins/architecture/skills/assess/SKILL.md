---
name: assess
description: Review the internal structure of a codebase or a structural change - drift from decisions, wrong dependencies, cycles, hot spots, needless layers, unconnected code - with evidence, cost and an ordered list. Triggers - "review the architecture of this code", "architecture drift", "is our structure ok", "راجع هيكل الكود", "الديون التقنية".
argument-hint: "[path, change or module]"
---

# Assess the structure

Goal: the few structural problems that really cost something, each with evidence and the smallest repair. Reply in the user's language. Lead with the answer and keep it short: this page is a checklist for you, not an outline for the reply. Servers, capacity and failure between deployed parts: `system-design:review`. Security, speed and business correctness have their own skills.

## Procedure

1. **Find the intent**: decision records, project instructions, rules file. Judge against that first, against general advice second. No intent written down: say so, and derive it from the majority of the code.
2. **Measure.** All three read only.
   - `node "${CLAUDE_PLUGIN_ROOT}/scripts/depmap.mjs" <path> [--rules <file>]`
   - `node "${CLAUDE_PLUGIN_ROOT}/scripts/coupling.mjs" <repo>`
   - `node "${CLAUDE_PLUGIN_ROOT}/scripts/audit-types.mjs" <path>`
3. **Follow two real changes** end to end, one read and one write, and count files, layers and repeated shapes.
4. **Work through the checks** in `references/checklist.md`. For a change instead of a system, only look at what the diff adds or moves.
5. **Try to disprove each finding.** A recorded exception? A reason in the history? A framework that connects it?
6. **Price it**: what does it cost per change or per incident, and how often? Heat matters more than ugliness.
7. **Order the repairs**: value and heat against risk, first step small. Hand over to `evolve`.

For a large system, or structure you wrote yourself, give the paths to the `architecture-reviewer` agent without your opinion.

## Severity

- **Major**: causes wrong data, leaks across a boundary that protects something, or makes most changes in a hot area expensive.
- **Medium**: a broken rule or cycle in an area that changes regularly.
- **Minor**: an inconsistency; mention at most five.

Not a finding: a pattern you would have chosen differently, one implementation behind an interface at a real edge, repeated shapes in different modules, code that nobody touches.

## Likely failures in this job

AR-01 recommending a pattern stack as the repair · AR-04 services as the repair · AR-05 a rewrite as the repair · AR-35 a finding never opened in the code · AR-40 a cost without a source.

## Output

Verdict: **Keep**, **Repair these places**, or **Change direction** · the intended and the real structure in five lines · findings with file and line, cost, smallest repair · what is good and must stay · order of steps · what was not checked.

## Prove it

- Each finding names a file and line that you opened, and a change or incident that it makes worse. A script lead alone is not a finding.
- Numbers come from the scripts' output, with the period and what was left out.
- If a tool failed or read few files, say so; don't fill the gap from impression.
- Never conclude "good architecture" from an empty list: say what was covered.
