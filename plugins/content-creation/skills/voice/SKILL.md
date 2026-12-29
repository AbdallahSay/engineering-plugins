---
name: voice
description: Load this for voiceover - preparing the text for speaking, recording on a phone, cleaning noise and setting loudness, or judging whether a free Arabic speech tool may be used. Triggers - "voiceover", "record the narration", "clean this audio", "text to speech Arabic", "تعليق صوتي", "نضّف الصوت", "الصوت واطي", "صوت بالذكاء الاصطناعي".
argument-hint: "[script or recording] [dialect]"
---

# Voice

Goal: a clear voice in the right dialect that fits the video's length, with a right to use it. Reply in the user's language. Lead with the answer and keep it short: this page is a checklist for you, not an outline for the reply.

## Before anything

The words must be approved (`video`, `${CLAUDE_PLUGIN_ROOT}/skills/video/references/script.md`), because each later change means a new recording. Ask: whose voice, which dialect, where it will be published, does the person agree in writing?

## Choose

1. **The owner or a member of the team, on a phone.** Right dialect, no licence question, free. Default.
2. **No voice**: captions and room sound. Many short videos need nothing else.
3. **Synthetic voice**: only standard Arabic or English, with a licence that allows it: `references/arabic-speech.md`. Say honestly that it is weaker, and look at the label rule.

Never imitate or clone a person's voice without written consent that names cloning. Public figures: no.

## Steps

1. Prepare the reading copy: numbers and symbols as words, marks on words with two readings, a slash for a pause. Check length: `check-text.mjs`, best with the speaker's own `--wps`.
2. Send the one-page recording guide: `references/recording.md`.
3. Listen through a person; you cannot hear. `node "${CLAUDE_PLUGIN_ROOT}/scripts/video.mjs" probe rec.m4a` gives length and loudness.
4. Clean: `node "${CLAUDE_PLUGIN_ROOT}/scripts/video.mjs" voice rec.m4a --out voice.wav`, look at the command, then `--run`.
5. Add it with `video.mjs sound`, then make captions from the **recording**, not from the script.

## Likely failures here

- CC-34 text longer than the video
- CC-40 names, numbers or unmarked words pronounced wrongly
- CC-28 a voice used without, or beyond, consent
- CC-30 a "free" voice whose licence forbids business
- CC-31 a synthetic voice without the label a platform needs
- CC-18 a dialect script read by a standard-Arabic voice

## Prove it

Do these silently; the reply gives the result in a line or two, and only what failed or needs the user in detail.

- `probe` of the cleaned file: length, loudness near −16 LUFS, peak below −1 dB.
- Rights row: speaker or tool, licence or consent file, date.
- The user, or a native speaker for a synthetic voice, listened to **all** of it. Give them the list of risky words with time marks.
- Never write "sounds natural" or "noise is gone": you measured level, not quality.
