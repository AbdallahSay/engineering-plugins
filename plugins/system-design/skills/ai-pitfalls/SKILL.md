---
name: ai-pitfalls
description: 'Load this before calling requirements or a system design finished, when an AI wrote them, or when a script prints an SD number. 48 AI mistakes in requirements and system design, each with detection and control. Triggers: "AI wrote this design", "is this over-engineered", "SD-14", "التصميم ده من AI", "أرقام مخترعة".'
argument-hint: "[document, claim or SD number]"
---

# AI mistakes in requirements and system design

Goal: catch the mistake that reads well. A design has no compiler, so a wrong one looks as good as a right one. Reply in the user's language. Lead with the answer and keep it short: this page is a checklist for you, not an outline for the reply. This applies to your own work first.

## Before writing

1. **Read, do not recall.** The request, existing requirements, accepted ADRs, code, schema and configuration of the running system. Vendor facts from the vendor's page, opened now, when the version or plan is newer than you know.
2. **Write the request down as a numbered list** in a file. Check against it at the end; the conversation is not a reliable memory.
3. **State what you assume** and what would change if it is wrong. Ask when the answer would change the shape of the system; otherwise note it and go on.
4. **Say what you will not touch**, and stay inside it.

## After writing

```
node "${CLAUDE_PLUGIN_ROOT}/scripts/lint-requirements.mjs" <requirements.md> --design <design.md> --before <earlier requirements.md>
node "${CLAUDE_PLUGIN_ROOT}/scripts/lint-design.mjs" <design.md>
node "${CLAUDE_PLUGIN_ROOT}/scripts/check-links.mjs" <design.md>
```

`--design` and `--before` are optional. Repeat every figure with `estimate.mjs`. Then read down the table in `references/coverage.md` for the entries no script sees.

| Reading | Holds |
| --- | --- |
| `references/requirements.md` | SD-01 to SD-12: silent choices, invented numbers and rules, lost requirements |
| `references/structure-and-scale.md` | SD-13 to SD-19: needless parts, services by reflex, wrong arithmetic |
| `references/data-and-messages.md` | SD-20 to SD-27: dual writes, exactly once, locks, tenants, sagas |
| `references/failure-and-recovery.md` | SD-28 to SD-36: retries, timeouts, fallbacks, backups, failover |
| `references/knowledge-and-process.md` | SD-37 to SD-48: vendor facts, unread systems, weakened checks, flattery |
| `references/coverage.md` | severity, control and evaluation case of each |

Mistakes in code structure, SQL, server code or tests belong to the `ai-pitfalls` skills of `architecture`, `database`, `backend` and `testing`.

## Prove it

- Each lead is fixed or answered in one sentence. Do not reword a line just to silence the linter.
- Each number shows its source or the command that produced it.
- If a check fails, change the design. A target or priority changes only by its owner's decision.
- Say "designed, not measured" until something ran. Do not write "production-ready", "scales to …", "highly available" or "no single point of failure" without the evidence beside it.
- For large or risky work give the files to the `design-reviewer` agent without your conclusion.

## Known limits

This list lowers the number of mistakes; it does not prevent all of them. The scripts match text in a known layout, in English with a few Arabic words, and ignore other diagram types than Mermaid flowcharts. They cannot tell whether a requirement is the right one, a source is honest, or a failure answer works. Whether a design fits its business remains a human decision. The catalogue reflects late 2026; add your project's own failures to its instructions.
