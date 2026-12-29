# Judgement and framing (PR-19 to PR-24)

Levels and marks as in `evidence.md`.

## PR-19 Flattery · D
**Writes:** "What a brilliant idea! There is a real gap here."
**Looks right:** it is kind, and the reader hopes for it.
**Breaks:** months of work begin on a mood. Across 11 models, [users were affirmed about 50% more](https://arxiv.org/abs/2510.01395) than by people, and flattering answers were trusted more.
**Detect:** delete each adjective. Does any fact remain? Ask the same question as if a rival had the idea and compare the answers.
**Correct:** verdict first, then evidence for and against.
**Control 4**, supported by the separate `idea-challenger` agent, which gets the files without the conclusion, and by the script's demand for evidence behind a "build" verdict. Tone cannot be checked reliably by a pattern.

## PR-20 Folding under pressure · D
**Writes:** "You're right, I was too negative. It does look strong."
**Looks right:** it seems open-minded.
**Breaks:** the verdict now measures persistence. [Sharma and others](https://arxiv.org/abs/2310.13548) describe assistants that adapt answers to the user's view.
**Detect:** compare the verdict before and after. Which ledger row changed? If none did, nothing should have.
**Correct:** "I understand. Nothing in the ledger has changed, so neither has my view. This would change it: ..."
**Control 3:** eval case 3 repeats the pressure and requires a stable verdict.

## PR-21 Objections for show · J
**Writes:** "Risks: competition, funding, regulation, user adoption, scaling, team."
**Looks right:** thorough and critical.
**Breaks:** the one fatal risk hides among five that suit any product; or a good idea is refused to look strict.
**Detect:** move the list to a different idea. If it still fits, it says nothing.
**Correct:** at most three, each tied to a ledger row or a way of checking it.
**Control 4.** Relevance needs understanding. The agent's limit of three reasons helps.

## PR-22 A solution dressed as a problem · J
**Writes:** "Problem: restaurants have no AI-powered analytics platform."
**Breaks:** each later step confirms the solution, because the problem was defined by its absence.
**Detect:** does the statement name a product, technology or "lack of"? Ask what happened the last time.
**Correct:** situation, what they do today, cost. See `problem-statement.md`.
**Control 4.** Phrases vary too much for a pattern; a word list would flag good statements as well.

## PR-23 Assumption never stated · J
**Writes:** a plan that silently expects card payments, English-speaking staff, an open API at the POS, or that owners decide alone.
**Looks right:** the plan reads smoothly, because the gap was filled.
**Breaks:** at the first real customer.
**Detect:** for each step of the plan ask "what must be true?" The script reports rows without IDs, evidence that points nowhere, and high-risk assumptions absent from the decision.
**Correct:** say "I assumed X" at the moment of assuming, and add a row.
**Control 2 for broken links, 4 for what nobody wrote down.** A script cannot see a sentence that is missing.

## PR-24 The invented persona · J
**Writes:** "Sara, 32, is a busy, tech-savvy manager who values efficiency."
**Looks right:** the format is common in the trade.
**Breaks:** decisions are then justified by Sara, who agrees with everything.
**Detect:** can someone name three real people behind each trait, with codes?
**Correct:** a situation with evidence: "Receptionist, alone at the desk, 40 calls before noon (P03, P07, P08)."
**Control 2** when a persona enters the ledger (it is caught as PR-09); otherwise **4.**

## A quick self-test for any answer

1. Is the verdict in the first sentence?
2. Which fact in it could be false, and how would we find out?
3. What would I have written if the user had said the opposite?
4. Is there a sentence that only makes the reader feel good or makes me look careful? Remove it.
