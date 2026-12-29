# Synthetic Arabic voices, free and lawful

State on 2026-12-28, from the makers' pages. None was run for this plugin: quality is **not** judged here.

| Tool | Program / voice licence | Arabic | Verdict |
|---|---|---|---|
| [SILMA TTS](https://huggingface.co/silma-ai/silma-tts) | MIT / Apache-2.0 | standard, accepts vowel marks; also English | best candidate for a trial; needs Python and FFmpeg, graphics card advised |
| [Chatterbox Multilingual](https://github.com/resemble-ai/chatterbox) | MIT | listed | retired by its maker in August 2026; adds an inaudible mark to the sound |
| [Piper](https://github.com/OHF-Voice/piper1-gpl) | GPL-3.0 / depends on voice | one Jordanian voice | **do not use**: no licence for the voice recordings was found |
| [MMS Arabic](https://huggingface.co/facebook/mms-tts-ara) | CC BY-NC | standard | **do not use** for business |
| Voices built into Windows | terms for published sound not found | Arabic voices exist as a language pack | ask Microsoft's terms first |
| Programs that call an online browser voice without an account | none | many, tempting | **do not use**: unofficial access to a service |

No free tool with a clear licence was found for Egyptian or Gulf dialects. A dialect script read by a standard voice sounds like a foreigner reading a joke. Either record a person, or write a standard script.

## When a synthetic voice is acceptable

Internal drafts to test timing, instructions that change often, accessibility versions, a text in standard Arabic or English without personal tone. Not: testimonials, a "customer", the owner's greeting, apologies.

## Trial before a decision

1. The user installs the tool themselves, following its page. The scripts here install nothing.
2. Prepare 12 sentences: a price, a time, a phone number, a Latin brand, a question, a list, a word with two readings with and without marks, the longest sentence, the client's name, the street, a date, an apology.
3. Two native listeners write down what they hear, without the text. Compare.
4. Count errors in names and numbers: **one** wrong price is a reason to reject. Naturalness comes second.
5. Record: tool, version, voice, licence link, date, listeners' result.

## Making it say the right thing

- Marks only where reading is ambiguous: `عدّل`, `مُتاح`, `يُطلب`. Full marks from an automatic program can be wrong, and then the error is spoken.
- Numbers in words, with the grammar of standard Arabic: مئة وعشرون جنيهاً. Let a person check gender and case of numbers; models are weak here.
- Latin names in Arabic letters as they are spoken: كيو آر.
- Short sentences, full stops for pauses. Generate sentence by sentence, so that one error does not cost everything.
- Keep the text file beside the sound; the captions come from what was generated, listened to and corrected.

## Label and consent

Platforms ask for a mark when realistic voices are generated: see `visual`, `references/rights-and-labels.md`. YouTube makes an exception for a clone of one's own voice ([page](https://support.google.com/youtube/answer/14328491?hl=en)); do not assume the same elsewhere. Reference sound for cloning must come from a person who agreed in writing to cloning, for these purposes. A voice from a film, video or call: never.
