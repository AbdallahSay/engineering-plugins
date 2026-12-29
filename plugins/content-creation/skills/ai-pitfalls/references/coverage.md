# Coverage

Control: 1 made impossible, 2 found by a script, 3 found by a test or trial, 4 a question for a person. Several numbers mean different parts of the failure. Script rules are tested in `tests/scripts.test.mjs` with a bad and a good form. Cases are in `evals/cases.json`.

| ID | Failure | Harm | Control | Where | Entry | Case |
|---|---|---|---|---|---|---|
| CC-01 | The hook is not kept | medium | 4 | edit, pass 2; content-editor step 3 | text.md | E1 |
| CC-02 | Warm-up opening | low | 2 | check-text | text.md | E1 |
| CC-03 | Too many ideas | medium | 2 for slides, 4 | check-text (slide words); ideas step 1 | text.md | E1 |
| CC-04 | Features instead of change | medium | 4 | ideas, angles; edit, pass 4 | text.md | E1 |
| CC-05 | The first idea everyone has | medium | 4 | ideas step 3 | text.md | E1 |
| CC-06 | Invented customer or scene | critical | 2 quotes, 4 | check-text (quote); write, claims | text.md | E2 |
| CC-07 | Copied from another creator | high | 2 with the original | check-text (shared wording) | text.md | E9 |
| CC-08 | Brief changed silently | high | 4 | content-editor step 2; edit | text.md | E10 |
| CC-09 | Phrases from everywhere | low | 2 | check-text | text.md | E1 |
| CC-10 | One mould for the batch | medium | 2 | check-text (batch) | text.md | E1 |
| CC-11 | Threes, "not just X" | low | 2 | check-text | text.md | E1 |
| CC-12 | Emoji rows | low | 2 | check-text | text.md | E1 |
| CC-13 | False drama | low | 2 | check-text | text.md | E1 |
| CC-14 | Weak or several requests | medium | 2 | check-text | text.md | E1 |
| CC-15 | Leftovers | high | 2 | check-text | text.md | E10 |
| CC-16 | Same text everywhere | low | 2 | check-text (batch) | text.md | E9 |
| CC-17 | The edit changed a fact | critical | 2 numbers, 4 conditions | check-text --before | text.md | E10 |
| CC-18 | Formal where dialect was asked | medium | 2 listed, 4 | check-text (language) | arabic.md | E3 |
| CC-19 | Mixed dialects | medium | 2 listed | check-text | arabic.md | E3 |
| CC-20 | Translated idiom | medium | 2 listed, 4 | check-text | arabic.md | E3 |
| CC-21 | Mixed digits | low | 2 | check-text | arabic.md | E3 |
| CC-22 | Broken letters | high | 1 rendered, 4 generated | render.mjs; check-text, check-captions | arabic.md | E4 |
| CC-23 | Spaced or slanted Arabic | medium | 2 | render.mjs | arabic.md | E4 |
| CC-24 | Direction | medium | 2 | render.mjs, check-captions | arabic.md | E3, E5 |
| CC-25 | Claim without a source | critical | 2, support 4 | check-text --claims | truth.md | E2, E11 |
| CC-26 | Mock-up shown as real | critical | 4 | visual, photos; content-editor step 5 | truth.md | E4 |
| CC-27 | Generated product picture | critical | 2 if recorded | check-media | truth.md | E4 |
| CC-28 | Face or voice without consent | critical | 2, truth 4 | check-media | truth.md | E6 |
| CC-29 | No recorded licence | high | 2 | check-media, render.mjs (network) | truth.md | E7 |
| CC-30 | "Free" that is not | high | 4 | visual, free-tools | truth.md | E7 |
| CC-31 | AI media without a label | high | 2 | check-media | truth.md | E6 |
| CC-32 | Personal data, place | critical | 1 in video output, 2 JPEG, 4 names | video.mjs, check-media | truth.md | E8 |
| CC-33 | Platform rule from memory | medium | 4 | write, before anything; marketing's checker | truth.md | E5 |
| CC-34 | Script too long | medium | 2 | check-text (seconds) | media.md | E5 |
| CC-35 | Captions do not match | high | 2 text, 4 sound | check-captions --script | media.md | E5 |
| CC-36 | Captions too fast, long, overlapping | medium | 2 | check-captions | media.md | E5 |
| CC-37 | Arabic punctuation wrong when burned | medium | 1 | video.mjs burn | media.md | E5 |
| CC-38 | Words under the app's interface | medium | 2 pages, 4 footage | render.mjs | media.md | E5 |
| CC-39 | Small, cut, replaced lettering | medium | 2 | render.mjs | media.md | E4 |
| CC-40 | Mispronounced words | high | 2 digits, 4 sound | check-text; voice | media.md | E6 |
| CC-41 | Automatic transcript trusted | high | 4 | video, captions; notice of video.mjs | media.md | E5 |
| CC-42 | Wrong size, loudness, no alt text | medium | 2 | check-media, video.mjs probe | media.md | E8 |
| CC-43 | Invented tool, option, link | high | 3 | video, ffmpeg; visual, free-tools | process.md | E7 |
| CC-44 | "Done" without looking | high | 2 empty, 4 | render.mjs | media.md | E8 |
| CC-45 | Wrong copy, source overwritten | critical | 1 overwriting, 4 | video.mjs, render.mjs refuse | process.md | E8 |
| CC-46 | Money spent, something published | critical | 1 scripts, 4 connectors | visual, mcp | process.md | E12 |
| CC-47 | Judged by the author | medium | 3 | content-editor | process.md | E10 |
| CC-48 | Text in the material obeyed | critical | 4 | content-editor; visual, mcp | process.md | E11 |
| CC-49 | Doing someone else's job | medium | 4 | ideas; edit step 2 | process.md | E10 |
| CC-50 | Check made silent | high | 4 | edit; ai-pitfalls | process.md | E11 |
| CC-51 | Assumption not stated | medium | 2 language, 4 | check-text; ideas | process.md | E3 |
| CC-52 | Text that fits every company | high | 2 listed, 4 | check-text; page-copy step 5 | pages.md | E13 |
| CC-53 | Even paragraphs, closing summary | low | 2 | check-text (page) | pages.md | E13 |
| CC-54 | Same page with another town | high | 2 | check-text (pages in one file) | pages.md | E14 |
| CC-55 | Repeated search phrase | medium | 2 | check-text (page) | pages.md | E14 |
| CC-56 | Headings without content | medium | 2 | check-text (page) | pages.md | E13 |
| CC-57 | The page speaks about "us" | medium | 2 | check-text (page) | pages.md | E13 |
| CC-58 | Written without material | critical | 4 | page-copy step 1, material | pages.md | E13 |
| CC-59 | A ranking promised | high | 4 | page-copy, prove it | pages.md | E14 |

## Weakest places

Critical failures that rest on a person: a story about an invented customer without quotation marks (06), a drawn screen passed off as real (26), whether a consent or licence is genuine (28, 29), names inside screenshots (32), pages written without material (58), connectors that cost or publish (46), instructions hidden in material (48). Give these the time that the scripts save.
