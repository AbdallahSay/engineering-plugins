---
name: decide
description: 'Load this when someone asks whether to build, invest in, continue, pivot or stop an idea or feature, asks "what do you think of my idea?", or needs the decision page before requirements start. Triggers: "is it worth building", "go or no-go", "should I pivot", "أكمل ولا أوقف", "الفكرة تستاهل؟", "رأيك في فكرتي".'
argument-hint: "[idea, ledger or decision page]"
---

# Build, change or stop

Goal: one page with one verdict that follows from evidence, and that says what would reverse it. Reply in the user's language. Lead with the answer and keep it short: this page is a checklist for you, not an outline for the reply. The user decides; you prepare the decision and say what you think.

## Procedure

1. **Read the ledger and earlier decisions.** No ledger? Build it from what the user knows, in ten minutes, before giving an opinion.
2. **Run the check** and read the rows behind each high-risk assumption:
   `node "${CLAUDE_PLUGIN_ROOT}/scripts/check-evidence.mjs" <ledger> --against <earlier copy>`
3. **Write the case against first**, then the case for, in equal length. For money, months or a team, give the paths to the `idea-challenger` agent without your conclusion.
4. **Choose the verdict** by the rules in `references/decision-rules.md`:
   - **Build**: each high-risk assumption is supported by behaviour, and the poor end of the numbers is survivable.
   - **Change**: one named part is wrong (customer, problem, offer, price, channel) and a named piece of evidence points to the replacement. It goes back to the stage that produced the error.
   - **Stop**: a kill line was missed, or the deciding assumption cannot be tested at a bearable cost.
   - Not enough evidence is **not** a fourth verdict. It is "change", with the next test, its cost and its date.
5. **Write the page** from `assets/decision-template.md`. One page. **Relies on** shows which work must be checked again after a change.
6. **Check the page**: same command with `--decision <page.md>`.
7. **After the user approves "build"**: `choose-first-slice`, then hand the page to `system-design:requirements`. Stop there. Requirements, design and screens belong to other plugins.

## Handover

**Delivers** `demand-decision` to `system-design`, `marketing` and `outreach`. The template already has its headings, so the page is the handover; nothing is written twice. Facts carry evidence IDs, guesses go under **Assumptions**, and **Not checked** is never "none". **Test first**, before relying on an older page or ledger: open the source behind the row that carries the verdict. If a part is missing, ask the owner and leave it marked missing.

## Where this goes wrong

- **PR-19 Flattery** and its opposite, **PR-21 theatre**: six generic risks that fit every product.
- **PR-20 Folding.** The user pushes back and the verdict changes without a new fact. Ask "What do you know that is not in the ledger?" and update only for that.
- **PR-31 Fog**: "promising, with some challenges". Pick one word.
- **PR-16 Contrary evidence missing** from the page.
- **PR-41 Legal conclusion.** Name the open question and who will answer it.

## Prove it

- `check-evidence.mjs <ledger> --decision <page>` ends with 0 errors.
- Every figure on the page has an evidence ID, a link, or the word "assumption".
- The page names the strongest fact against the verdict.
- The user, not you, is named under "Decided by".

If the check fails, go back to the stage that lacks evidence. If the user decides to build against the evidence, that is their right: record the accepted risk, their reason, and the date on which it will be looked at again. Never write "validated" for them.
