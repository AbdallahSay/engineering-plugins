# Editing with FFmpeg

`video.mjs` covers the usual jobs. It needs `ffmpeg` and `ffprobe` on the PATH, prints the exact command, and works only with `--run`. Output names must be new. FFmpeg is free software; full builds are under the GPL, which binds people who distribute FFmpeg, not your videos ([licence page](https://ffmpeg.org/legal.html)).

`V` below stands for `node "${CLAUDE_PLUGIN_ROOT}/scripts/video.mjs"`.

| Job | Command |
|---|---|
| Know the file | `V probe raw.mp4` |
| Keep parts | `V cut raw.mp4 --keep 0:03-0:07.5,0:12-0:15 --out cut.mp4` |
| Landscape to 9:16 | `V vertical cut.mp4 --focus 60 --out v.mp4`, or `--fit` when nothing may be lost |
| Photos to video | `V stills a.png b.png --each 3 --out s.mp4` |
| Join | `V join a.mp4 b.mp4 --out all.mp4` |
| Clean the voice | `V voice rec.m4a --out voice.wav` |
| Voice and music | `V sound all.mp4 --voice voice.wav --music track.mp3 --out mix.mp4` |
| Captions in the picture | `V burn mix.mp4 --captions final.srt --out final.mp4` |
| Cover | `V thumb final.mp4 --at 0:01 --out cover.png` |
| Photo | `V photo plate.jpg --ratio 4:5 --bright 8 --grey --out plate-post.png` |
| Object from a plain sheet | `V cutout cup.png --key 0xF2F2F0 --out cup-cut.png` |

## Order that saves work

cut → vertical → join → sound → **watch** → captions → burn → probe. Captions come after the last cut: a shift of half a second makes all of them wrong. Keep the version without captions; other platforms need it.

## Details that decide the result

- **Sound replaces sound.** `sound` drops the clip's own audio. To keep the original voice, extract and clean it with `voice clip.mp4 --out voice.wav`, then use it as `--voice`.
- **Music**: starts at −20 dB and drops further under the voice. If the words are not clear on a phone speaker, use `--music-db -26`.
- **Loudness** is measured first and applied in a second pass ([the filter author's explanation](https://k.ylo.ph/2016/04/04/loudnorm.html)). Target −16 LUFS, true peak −1.5 dB: this plugin's default, not a platform rule. Platforms may adjust it themselves.
- **Crop**: `--focus` is fixed for the whole clip. If the subject walks, cut into parts with different focus. Look at the first and last frame of each part.
- **Quality**: small sources do not become sharper. Do not enlarge a 480p video and call it HD.
- **Turned phone videos**: FFmpeg turns them itself; `probe` tells you the visible size.
- **Metadata** is removed, location included. This can also remove a "made with AI" mark such as Content Credentials. Such media must then be labelled by hand: see `visual`, rights and labels.

## When it fails

| Message | Meaning |
|---|---|
| already exists, choose a new name | protection of your files; do not delete the old one to continue |
| No such filter: 'ass' or 'whisper' | a small build without that part. A full build has it. The user installs it |
| The font line shows another family | that font is not installed: choose with `--font` |
| The sound could not be measured | silent track, or no speech recorded |

## By hand

For what the script lacks (speed changes, transitions, moving titles), write the FFmpeg command, look up each filter's options with `ffmpeg -h filter=<name>` in the installed version, show it, and then run it to a new file. Do not write filter options from memory (CC-43). Longer edits are more comfortable for a person in [Kdenlive](https://kdenlive.org/), free and open source.

Never build a shell line from a file name you did not write: quote it, or use the script, which passes names without a shell.
