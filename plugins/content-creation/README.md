# content-creation

## What it does

Helps Claude turn a request into finished pieces for your approval: posts, carousels, scripts, images, short captioned videos, voiceover, and the text of your own web pages, in English and Arabic (Egyptian, Gulf, standard). It does not choose audience, channels or dates (`marketing`), design a brand or screens (`ui-ux`), handle indexing and page structure (`seo`), and it never publishes.

## Install

```
/plugin marketplace add AbdallahSay/engineering-plugins
/plugin install content-creation@engineering-plugins
```

Needs Claude Code, and Node 20 or later for the scripts. Images need Chrome, Edge or Chromium. Video and sound need FFmpeg with `ffprobe`; without it you get scripts, captions and images. No account, no paid tool.

## Skills

| Skill | Use it when | English | Arabic |
|---|---|---|---|
| `ideas` | There is a brief but no angle | "What should we post?" | "ننزل إيه؟" |
| `write` | Posts, captions, announcements | "Write a caption for this" | "اكتب بوست" |
| `page-copy` | Text of your site and product pages | "Rewrite our home page" | "اكتب نص الموقع" |
| `arabic` | Any Arabic text or picture | "This sounds translated" | "الكلام مترجم" |
| `video` | Reels, captions, cutting | "Add Arabic captions" | "اعمل ريل" |
| `visual` | Images, carousels, free tools | "Design a post" | "صورة بوست" |
| `voice` | Recording and cleaning a voice | "Clean this audio" | "نضّف الصوت" |
| `repurpose` | One piece into several | "Turn this into a carousel" | "حوّل ده لبوستات" |
| `edit` | Before calling it finished | "Is it ready?" | "جاهز ينزل؟" |
| `ai-pitfalls` | Doubting a piece, or a CC number | "Is this made up?" | "الكلام ده منين؟" |
| `learn` | Sources and exercises | "Teach me copywriting" | "اتعلم كتابة محتوى" |

The agent `content-editor` judges a piece independently and changes nothing.

## Scripts

From this folder:

```
node scripts/check-text.mjs assets/carousel.md
node scripts/check-captions.mjs assets/example.srt
node scripts/check-media.mjs assets
node scripts/render.mjs assets/post-ar.html --size 1080x1350 --out out
node scripts/video.mjs burn clip.mp4 --captions assets/example.srt --out final.mp4
node --test tests/scripts.test.mjs
```

The first three read the files you name and print leads; unfilled templates give some. `render.mjs` turns a page into images or video. `video.mjs` cuts, crops, joins, cleans sound, adds music and captions; `clip.mp4` is your file. Both show their plan and write only with `--run`, always to a new name. No script downloads, installs, uploads or replaces a file.

## Works with

- **Receives:** `content-brief` and `message` (marketing), `released-facts` (operations), `page-map` (seo), `screens` and `brand-kit` (ui-ux), `audience-insight` (marketing), `social-results` (social), `ad-notes` and `ad-results` (paid-media), `published-article` and `blog-results` (blog).
- **Delivers:** `content-pack` (to marketing), `page-copy` (to ui-ux, frontend and seo).

Without them it asks you, or uses neutral colours and fonts and says so.

## Conditions

- Every number, price, feature and quotation needs a source. No invented customers, reviews, people or screens.
- No generated picture of a product or dish the customer will not get.
- No face, voice or likeness without written consent. Media, music and fonts need a recorded licence.
- You approve the text before filming, and any cost before credits are used. Publishing is yours.
- It refuses copied posts, cloned voices without consent, pages that differ only by a town name, and tricks against AI detectors.
- It stores only files in the folder you choose.

## Known limits

- Scripts do not hear, judge beauty, or know whether a claim, licence or consent is genuine.
- Gulf Arabic is a draft until a native reader has seen it.
- Free Arabic synthetic voices cover standard Arabic only. None was tried, nor was transcription with a real model.
- Speaking speeds, slide lengths and sizes are partly judgement, and marked so.
- Platform rules, licences and tool terms were read on 28 December 2026. Check again; AI label rules in Egypt and the Gulf are only partly known. Not legal advice.
- No search position or reach is promised.

## Sent outside the computer

By the plugin and its scripts: nothing. The browser used for rendering is blocked from the internet unless you add `--allow-network`. Claude looks up rules with your own web tools. Connected services receive a file only if you ask.
