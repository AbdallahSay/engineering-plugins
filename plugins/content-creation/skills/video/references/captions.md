# Captions

Many people watch without sound, and some cannot hear it. Captions are part of the video. They also include meaningful sounds and who speaks when that is not visible ([W3C](https://www.w3.org/WAI/media/av/captions/)).

## Numbers

| Rule | Value | Source |
|---|---|---|
| Characters a line | 42 at most | Netflix [Arabic](https://partnerhelp.netflixstudios.com/hc/en-us/articles/215517947-Arabic-Timed-Text-Style-Guide), [English](https://partnerhelp.netflixstudios.com/hc/en-us/articles/217350977-English-USA-Timed-Text-Style-Guide) |
| Lines | 2 at most | same |
| Speed | 20 characters a second for adults, 17 for children | same |
| Time | 5/6 s to 7 s | [general guide](https://partnerhelp.netflixstudios.com/hc/en-us/articles/215758617-Timed-Text-Style-Guide-General-Requirements) |

These are made for television pictures. In a vertical video with large letters use about 24 characters a line (`--max-line 24`): own rule of thumb.

**A disagreement:** Netflix's guide asks for standard Arabic in subtitles. Captions of the *same* speech should show what is said, dialect included; otherwise reader and listener get two texts. Use standard Arabic only when captions *translate* another language or the brief asks for it.

## Making them

1. **From the approved script**, if the speaker followed it: split into units of sense, then set times while listening.
2. **From the sound**, for free speech. `video.mjs transcribe` uses Whisper inside FFmpeg with a model file that the user downloads (see `visual`, `references/free-tools.md`). Then correct **every** line against the sound. With Whisper large-v3, the word error rate over eight Arabic dialects averaged 63% in one benchmark; for Egyptian it was 59%, or 49% when spelling was unified first ([Casablanca](https://arxiv.org/pdf/2410.04527)). Whisper can also write sentences that nobody said ([model card](https://huggingface.co/openai/whisper-large-v3-turbo)). For Egyptian or Gulf speech, typing from hearing is often quicker than correcting.
3. Free by hand: Kdenlive or any subtitle editor, saved as SRT, UTF-8.

## Splitting

- Break where the voice pauses. Do not separate a noun from its adjective, a preposition from its noun, or a number from its unit.
- Do not reveal the answer before it is spoken.
- Start with the voice, or up to a quarter second before.
- Not a word at a time unless the user wants that style: it forces the eye to stay on the text.

Bad:
> عدّل السعر من
> الموبايل وكل اللي هيفتح المنيو بعد كده هيشوف

Good:
> عدّل السعر من الموبايل،
> واللي يفتح المنيو يشوف الجديد.

## Arabic in the picture

An ordinary SRT burned with FFmpeg's `subtitles` filter shows joined letters but puts the final full stop, "!" and brackets on the wrong side (CC-37). This was seen here with version 9.1. `video.mjs burn` avoids it. It also draws Latin words and brackets with a second font, because many Arabic fonts have none and the replacement has another size. If you choose other fonts, compare sizes and adjust `--latin-scale`.

Position: the script leaves 36% free below on vertical video. Meta asks advertisers to keep about the lower 35% of a 9:16 reel free ([guide](https://developers.facebook.com/documentation/ads-commerce/marketing-api/creative/reels-ads)); TikTok publishes separate safe-zone files for right-to-left interfaces, and the area depends on the length of the description ([page](https://ads.tiktok.com/resources/help/article/tiktok-auction-in-feed-ads)). Check in the app's preview.

## Upload a file or burn in?

Burned captions look the same everywhere and cannot be switched off, searched or translated. A caption file can. Where the platform accepts an SRT, upload it as well or instead. Not both visible at once.

## Checks

`node "${CLAUDE_PLUGIN_ROOT}/scripts/check-captions.mjs" final.srt --script spoken.txt --length 20`

It finds wrong times, overlaps, speed, long lines, damaged letters, lines that begin with Latin, and words that differ from the script. It does not hear. The last check is a person who watches with sound.
