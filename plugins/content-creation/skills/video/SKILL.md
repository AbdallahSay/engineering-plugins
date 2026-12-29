---
name: video
description: Load this to make a reel, short, story or demo video - script and shot list, filming guide, cutting, vertical crop, burned captions, animation from HTML, thumbnail. Free, with FFmpeg on this computer. Triggers - "make a reel", "video script", "add captions", "cut this video", "اعمل ريل", "سكريبت فيديو", "ترجمة على الفيديو", "قص الفيديو".
argument-hint: "[idea or video file] [seconds] [platform]"
---

# Short video

Goal: a short video that works without sound in its first second, says one thing, and has captions that match the voice. Reply in the user's language. Lead with the answer and keep it short: this page is a checklist for you, not an outline for the reply.

## Before anything

Read the brief, voice and claims. Ask what exists: footage, a person who agrees to appear, a working product to film, the length. Check the platform's length and ratio as in `write`. Test programs: `ffmpeg -version`. If FFmpeg is missing, say so and deliver script, shots and captions; do not install it.

## Choose the cheapest true route

| You have | Do |
|---|---|
| A phone and the real product or place | film it: the most convincing. `references/filming.md` |
| Only text and a message | animated scenes from HTML: `references/animation.md` |
| A page with its own moving moment | film that moment first (`screens` from `ui-ux`, field "Signature moment"): the post and the page then show the same thing |
| Photos | `video.mjs stills` |
| Old landscape footage | `cut`, then `vertical` |

Screen recordings show the real product with test data. A drawn screen is labelled as a drawing.

## Steps

1. Script and shots in `${CLAUDE_PLUGIN_ROOT}/assets/script-and-shots.md`, following `references/script.md`. Run `check-text.mjs`: it says how long it takes to speak.
2. The user approves the words **before** anything is filmed or rendered.
3. Record or render. Voice: `voice`.
4. Edit: `references/ffmpeg.md`. Each `node "${CLAUDE_PLUGIN_ROOT}/scripts/video.mjs" …` shows its command first; add `--run` when it is right. Originals are never overwritten.
5. Captions: `references/captions.md`, then `node "${CLAUDE_PLUGIN_ROOT}/scripts/check-captions.mjs" <file.srt> --script <spoken.txt>`.
6. Burn, take a thumbnail, watch.

## Likely failures here

- CC-34 a script that needs 40 seconds for a 20-second video
- CC-35, CC-41 captions copied from the plan or a transcript, not from what is heard
- CC-37 Arabic full stops and brackets on the wrong side
- CC-38 words under the app's buttons and description
- CC-26 a drawn or future screen shown as the real product
- CC-44 "video done" without having looked at a frame

## Prove it

Do these silently; the reply gives the result in a line or two, and only what failed or needs the user in detail.

- `video.mjs probe <final>`: size, length, loudness.
- Look at the frames at 0 s, at each scene change and at the end: `video.mjs thumb`, then open the PNG. You cannot hear the sound or see motion: say so, and ask the user to watch once with sound and once without.
- Captions checked after the last cut, not before it.
- Not allowed without a person: "the voice sounds natural", "the captions match". You compared text with text.
