---
name: explain
description: Load this to write or repair a blog article, tutorial, how-to, error write-up or technical explanation, in Arabic or English, so that a stranger can follow it and it does not read like AI. Triggers - "write the article", "explain this error", "tutorial", "اكتب المقال", "اشرح", "مقال شكله AI", "الشرح مش واضح".
argument-hint: "[question, or draft file]"
---

# Write an article that teaches

Goal: the reader arrives with a problem and leaves having solved or understood it. Reply in the user's language. Lead with the answer and keep it short: this page is a checklist for you, not an outline for the reply.

1. **Proof first.** Repeat the thing: cause the error, run the repair, measure before and after. Write each number and command into `.blog/proof/<name>.md` as you see it. Could not repeat it? Then the article says so, or waits.
2. **One reader, one question**, and what they already know. The title is that question or its answer, in their words.
3. **Shape** for the kind → `references/shapes.md`. The answer stands in the first lines; the story comes after, if it helps.
4. **Explain** → `references/explaining.md`: example before rule, one new thing at a time, each term said once in plain words.
5. **Voice** → `references/voice.md`. Arabic: `content-creation:arabic` as well.
6. **Show** what words cannot: real screenshot, before and after, small diagram, something to click. Code can be copied and shows the expected output.
7. **End** when the reader has it. No summary of what they just read. One link onwards.
8. `node "${CLAUDE_PLUGIN_ROOT}/scripts/blog.mjs" check <blog> <name>`. Repair the cause; never bend the proof file to silence it.

Draft: `_drafts/<latin-name>.md` with `title`, `description`, `kind`, `topic`.

## Does it read like AI?

What gives it away is the missing person: nothing seen, nothing doubted, every paragraph equally long. So the cure is a detail only this work has, what was tried and failed, and where it does not hold. Never planted mistakes, an invented memory, or tools that promise to hide AI: that is deceit, and it repairs nothing.

## Likely failures here

- BL-11, BL-12 numbers and commands nobody saw or ran
- BL-23 the repair without the cause, so it returns
- BL-05, BL-04 worn phrases; the same skeleton every week
- BL-24 steps that skip what the writer takes for granted
- BL-29 the owner's failure as the headline, where the reader's gain belongs
- BL-20 "I was up all night" that never happened

## Prove it

- Somebody follows only the text in a clean folder and reaches the result. Not done: say so.
- Each paragraph: could it stand in anybody's blog? Then it goes, or gets a fact.
- List for the owner the sentences that speak for them in the first person.
