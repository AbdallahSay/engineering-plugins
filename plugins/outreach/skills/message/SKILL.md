---
name: message
description: Load before writing any first message, card, visit opening or contact form to a named business, or choosing the channel. Checks consent, platform rules and law first, then drafts for approval. Triggers - "write a cold message", "WhatsApp to owners", "first email", "اكتبلي رسالة للعميل", "نكلمهم على واتساب".
argument-hint: "[lead id] [channel]"
---

# Message: one business, one true observation

Answer in the user's language; write the draft in the customer's. Lead with the answer and keep it short: this page is a checklist for you, not an outline for the reply. Claude drafts. **Nothing is sent without the user's approval of that exact recipient, text and channel.** A general "send them all" is not that approval (OR-26).

Text for many people belongs to `marketing`.

## Incoming

- `released-facts` from operations: version, address, what works now, what is not available, checked from outside. **Test first:** open the address, or ask the user to, and compare one named feature. Without it, ask which features customers can use today, and promise only those.
- `message` from marketing: audience, promise, proof, words to avoid. **Test first:** does the proof have a source, and is this the same audience? If not, leave the promise out.

If a part is missing, ask the user and never guess. Keep facts, assumptions and "not checked" apart in what you show.

## Steps

1. Choose the channel with [channel-rules.md](references/channel-rules.md), then ask the script:

   ```bash
   node "${CLAUDE_PLUGIN_ROOT}/scripts/leads.mjs" can "path/to/leads.json" L001 visit
   ```

   A refusal is final for now. Offer a lawful way: a visit, a form that accepts offers, an introduction, or a card or QR code so that they write first. **Cold WhatsApp is not one of them** (OR-28). For calls, email and direct messages read [law.md](references/law.md) and advise a legal check.
2. Open the lead's evidence. No observation, no message.
3. Write with [writing.md](references/writing.md) and [local-practice.md](references/local-practice.md): who I am, what I saw, what I made for you, one easy question, easy no. Structures: [Egyptian](assets/messages-ar-eg.md), [Gulf](assets/messages-ar-gulf.md), [English](assets/messages-en.md).
4. Put at most ten drafts in a file like [messages.example.json](assets/messages.example.json) and check:

   ```bash
   node "${CLAUDE_PLUGIN_ROOT}/scripts/check-message.mjs" "path/to/messages.json" --leads "path/to/leads.json"
   ```

5. Show recipient, channel, **full text**, source of the observation and code for each. The user approves codes.
6. The user sends. Record it with `leads.mjs log … --approved NAME --code CODE`. Any later change needs a new code and a new yes (OR-27).

## Likely failures here

OR-14 swapped name · OR-15 empty praise · OR-20 false familiarity · OR-21 claim without proof · OR-22 missing feature · OR-23 wrong recipient · OR-24 wrong dialect · OR-28 cold WhatsApp.

## Prove it

- The script shows no errors, run with `--leads`. Without `--leads` say "permission not checked".
- Read each text aloud as the owner: could it go to the shop next door? Then rewrite it.
- A native speaker of that country read the dialect, or you say nobody did.
- Never say "sent" for something you did not see sent, or "legal" about a channel.

Next: `outreach:follow-up`.
