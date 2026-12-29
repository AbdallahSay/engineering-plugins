# Video, captions, pictures, sound

**CC-34 Script too long to say.** 95 words for 20 seconds. On paper it looks short. The speaker hurries, or the video doubles. Find: `check-text` with `type: script` and `seconds:`. Right: Arabic about 2.0 words a second, English 2.5, or measure the speaker; remove an idea. Basis: own planning values from two studies: `video`, script. Control 2.

**CC-35 Captions do not match the voice.** They were written from the script; the speaker said something else. Text and picture both look fine. Deaf viewers get another message. Find: `check-captions --script` with the text *typed from the sound*; a person watches. Right: captions after the last cut. Basis: documented need ([W3C](https://www.w3.org/WAI/media/av/captions/)). Control 2 against text, 4 against sound: the script cannot hear.

**CC-36 Captions too fast, long or overlapping.** Whole sentences for one second. Correct words, impossible to read. Find: `check-captions`. Right: 2 lines, 42 characters, at most 20 a second, 5/6 to 7 seconds. Basis: official guide of one large service ([Netflix](https://partnerhelp.netflixstudios.com/hc/en-us/articles/215758617-Timed-Text-Style-Guide-General-Requirements)). Control 2.

**CC-37 Arabic punctuation on the wrong side when burned.** FFmpeg's `subtitles=file.srt` is the standard answer. Letters join correctly, so it seems done; the full stop and brackets stand on the right. Find: look at a frame with "(120 جنيه).". Right: `video.mjs burn`. Basis: seen here with FFmpeg 9.1; cause documented by [libass](https://github.com/libass/libass/wiki/Libass'-ASS-Extensions). Control 1 through the script.

**CC-38 Words under the app's interface.** Title at the bottom of a reel, where buttons and description lie. On the computer the frame is free. Find: `render.mjs` reports text in the lower 35% of 9:16. Right: message in the upper two thirds; preview in the app. Basis: official for ads ([Meta](https://developers.facebook.com/documentation/ads-commerce/marketing-api/creative/reels-ads)). Control 2 for rendered pages, 4 for footage.

**CC-39 Small, cut or replaced lettering.** 22 px in a 1080 px picture; the last word outside; brand font not installed. In the HTML everything is there. Find: `render.mjs`: small and clipped text, missing pictures, names of the fonts used. Right: 32 px and more, install or change the font. Basis: judgement. Control 2.

**CC-40 Mispronounced words.** عَدَل for عدّل, "one hundred twenty" in the wrong form, Latin names spelled. The text is right, so nobody listens to all of it. Find: `check-text` reports digits in spoken parts; a native listens with a list of risky words. Right: numbers as words, marks on ambiguous words. Basis: judgement. Control 2 for digits, 4 for sound: nothing here hears.

**CC-41 Automatic transcript trusted.** It reads fluently, also where it is wrong, and can contain sentences nobody said. A wrong price in the captions. Find: compare line by line with the sound. Right: correct everything, or type from hearing. Basis: documented ([errors in dialects](https://arxiv.org/pdf/2410.04527), [warning on the model card](https://huggingface.co/openai/whisper-large-v3-turbo)). Control 4: finding the error needs hearing.

**CC-42 Wrong size, ratio, loudness, or no alt text.** 1080×1080 for a reel; slides of different ratio; sound too low. The preview adapts silently. Cropped heads, black bars. Find: `check-media --size`, `video.mjs probe`. Right: settle size before design. Basis: platform pages. Control 2.

**CC-44 "Done" without looking.** The command ended without error, so the picture is reported as finished. It may be empty: during the building of this plugin an Arabic page came out as a plain grey picture with exit code 0. Find: open the file; `render.mjs` reports almost empty pictures and an empty first frame. Right: name the file and what is visible in it. Basis: seen here, twice. Control 2 for empty, 4 for ugly or wrong.
