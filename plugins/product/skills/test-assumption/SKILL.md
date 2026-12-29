---
name: test-assumption
description: 'Load this before building anything to "see if people want it": choosing the riskiest assumption, designing an MVP, landing page, pilot, pre-sale or fake-door test, setting kill criteria, or reading the result. Triggers: "validate my idea", "MVP", "did the test work?", "اتأكد من الفكرة", "نختبر الطلب", "التجربة نجحت؟".'
argument-hint: "[idea, assumption or result]"
---

# Test the riskiest assumption

Goal: the smallest honest experiment that could prove the idea wrong, with the line drawn before the data arrives. Reply in the user's language. Lead with the answer and keep it short: this page is a checklist for you, not an outline for the reply.

## Procedure

1. **List what must be true** and rate each by two questions: how bad if false, how little do we know? The one that is worst in both is first. Not the easiest one, and not the one that is fun to build.
2. **Turn it into a sentence that can fail**: "At least 6 of 25 clinic owners we visit pay 300 for a three-month pilot by 2027-02-15."
3. **Choose the cheapest test** that produces behaviour, not opinion. Software is the last choice. → `references/experiments.md`
4. **Set the line before starting**: number, deadline, and what we do on each side. → `references/thresholds.md`
   `node "${CLAUDE_PLUGIN_ROOT}/scripts/read-result.mjs" --plan <kill %> <hoped %>`
5. **Write it into the ledger** with today's date in `Set`, then keep a copy or a commit. → `references/evidence-ledger.md`, template in `assets/ledger-template.md`
6. **Check the ethics and rules**: nobody is misled about what exists or loses money, no message without consent. Ask the user before anything is published, sent or charged. You never do these on your own.
7. **Run it to the planned end**, counting everybody who was asked, including those who did not answer.
8. **Read it once**:
   `node "${CLAUDE_PLUGIN_ROOT}/scripts/read-result.mjs" 7/40 --kill 10% --planned 40`
9. **Record and go to `decide`.** An unclear result means a better test, or a decision under uncertainty said aloud. It never means "promising".

## Where this goes wrong

- **PR-30 Building first.** "MVP" gets read as a small version of the product. First ask what could be learned by hand this week.
- **PR-25 No kill line**, or one that cannot be missed ("if people like it").
- **PR-26 Moving the line** after seeing the result.
- **PR-27 Testing the safe thing**, such as whether the page loads or whether people click a free offer.
- **PR-28 Stopping at the first good day.**
- **PR-29 A test that deceives** or breaks a messaging rule.

## Prove it

- `node "${CLAUDE_PLUGIN_ROOT}/scripts/check-evidence.mjs" <ledger> --against <copy from before the test>` shows no PR-25, PR-26 or PR-44.
- You can say which result would have stopped the idea, and it was possible.
- Raw counts are kept: asked, answered, did it.

If the check reports a problem, repair the experiment or state the weakness in the decision. Do not edit the ledger until it passes (PR-44). The same assumption failing three times for the same reason ends the testing: take it to `decide`. Never claim "validated"; say what was done, by how many, of how many asked.
