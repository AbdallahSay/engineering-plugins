# Doing the paid job for free

Checked on the makers' pages on 2026-12-28. A tool passes when the program **and** its model or voice allow commercial use, it runs on Windows, and no unofficial access to a paid service is involved. "Free plan" is not free: limits, watermarks and terms change. Recheck before installing; the user installs, never the scripts.

## What this plugin does itself

| Usually paid | Here | Tried |
|---|---|---|
| Design tool for posts, carousels | HTML and SVG with `render.mjs`, installed browser | yes, Arabic and English |
| Animated text videos | `render.mjs --video` | yes |
| Cutting, crop, joining, thumbnails, music mix, loudness | `video.mjs` with FFmpeg | yes, with test material |
| Automatic captions with Arabic | own SRT, `check-captions.mjs`, `video.mjs burn` | yes |
| Voice cleaning | `video.mjs voice` | yes, on a synthetic recording; judge by ear |
| Transcript | `video.mjs transcribe` + Whisper model | **no**: no model file was present |
| Photo correction, simple cut-out | `video.mjs photo`, `cutout` | yes, on a test picture |
| Content planning tool | `../../../assets/production.csv`, opens in any spreadsheet | yes |
| Phrase and grammar assistant | `check-text.mjs` and the `edit` passes | yes |

## What the user can add

| Job | Tool | Licence of program / model | Arabic | Needs |
|---|---|---|---|---|
| All video work | [FFmpeg](https://ffmpeg.org/) full build | GPL or LGPL / – | yes with libass | download |
| Editing by hand | [Kdenlive](https://kdenlive.org/) | free, open source | not tested | download |
| Transcript | [Whisper models for whisper.cpp](https://huggingface.co/ggerganov/whisper.cpp) | MIT / MIT | weak for dialects: see `video`, captions | file of 466 MB (small) to 2.9 GB (large) |
| Background | [rembg](https://github.com/danielgatis/rembg) with `birefnet-general` | MIT / [BiRefNet](https://github.com/ZhengPeng7/BiRefNet) MIT | – | Python. **Not its default model**: that one needs a paid licence for commercial use |
| Arabic voice | [SILMA TTS](https://huggingface.co/silma-ai/silma-tts) | MIT / Apache-2.0 | standard only | Python, graphics card advised. See `voice` |
| Pictures | [Z-Image-Turbo](https://huggingface.co/Tongyi-MAI/Z-Image-Turbo) | Apache-2.0 | no Arabic lettering | about 16 GB of graphics memory |
| Video clips | [Wan 2.2](https://github.com/Wan-Video/Wan2.2) | Apache-2.0 | – | the 5B model: 24 GB for about 5 seconds at 720p |

None of the tools in this second table except FFmpeg was run here. BiRefNet's author allows commercial use while part of the training data was for research: tell the client who is careful.

## Failed the test

| Tool | Reason |
|---|---|
| rembg with its default model | commercial use needs a paid agreement |
| Piper's only Arabic voice (ar_JO kareem) | the source of the voice shows no licence |
| MMS Arabic voice (facebook/mms-tts-ara) | CC BY-NC: not commercial |
| Libraries that use the reading voice of a browser without permission | unofficial access to a service |
| Voices built into Windows | terms for publishing the sound were not found |
| DaVinci Resolve free edition | terms for commercial use not found on the page: unverified |

## Where free is weaker, honestly

- **AI video**: short, unstable, expensive hardware. A phone and a window win for a small business.
- **Arabic synthetic voice**: no free tool with a clear licence was found for Egyptian or Gulf. A person's voice is better.
- **Automatic Arabic transcripts**: correction may take longer than typing.
- **Cut-outs of hair, glass and steam**: need work by hand.
- **Templates**: fewer ready designs. In return, they are not everybody's.

## If the user still wants a paid service

Name the exact step that is missing, one tool, the price from its page today, and whether it renews. Wait for a yes for that amount. Test on one piece. Record the terms in the rights table.
