---
name: follow-up
description: Load when a contacted business was silent, answered, hesitated or refused, and before writing any second message or deciding to stop. Triggers - "they didn't reply", "follow up", "he said maybe", "ماردش عليا", "أتابع معاه إزاي", "قالي إن شاء الله".
argument-hint: "[lead id] [what they answered]"
---

# Follow up: something new, or stop

Answer in the user's language. Lead with the answer and keep it short: this page is a checklist for you, not an outline for the reply. A follow-up is a new contact: it needs its own permission check, code and approval. Every step works with the lead file and paper; no paid sequence tool.

## Steps

1. Record what they really said, in their words, before interpreting:

   ```bash
   node "${CLAUDE_PLUGIN_ROOT}/scripts/leads.mjs" log "path/to/leads.json" L001 --dir in --channel visit --outcome maybe --note "their words"
   ```

2. Read the answer with [answers.md](references/answers.md). "إن شاء الله" is `maybe`. "No" ends it. A request to stop is `optout`, for ever and on every channel.
3. See what is due with `leads.mjs due`, then ask `leads.mjs can` for each. A refusal is final: do not change the channel, the name or the limit to get past it (OR-32, OR-47).
4. Write only if there is something new for them: the answer to their question, the finished sample, a date they gave. "Just checking in" is not new.
5. Check with `check-message.mjs --leads`, using `"step": "followup"`. Show full text and code. Wait for the user's yes.
6. After the third contact without an answer, close it as `lost` with the reason "no answer".

They wrote with a question? Answer that question first, truthfully, in the same channel. "I don't know, I will find out by Sunday" is a good answer when Sunday is kept.

## Likely failures here

OR-31 contact after a no · OR-32 opted-out business comes back under a new name · OR-33 too many, or empty · OR-34 bad hour · OR-35 polite maybe counted as yes · OR-25 pressure or guilt · OR-46 limits forgotten in a long session.

## Prove it

- Show the log lines and the result of `can` from **today**, not from earlier in the session.
- Point to the new thing in the text. If you cannot, do not send.
- If the script refuses, report the reason and the date when it may change, or "never".
- Do not say "interested" about anyone who has not agreed to a dated step.

Next: `outreach:meet` when they agree to a time, `outreach:pipeline` for the numbers.
