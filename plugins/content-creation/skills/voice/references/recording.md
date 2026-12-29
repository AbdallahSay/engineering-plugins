# Recording a voice on a phone

Numbers are working values by judgement; the loudness method is documented in `video`, `references/ffmpeg.md`.

## The page to give to the speaker

1. **Room**: small, with soft things: bedroom, open wardrobe, parked car with the engine off. Kitchen, bathroom and empty office echo. Clap once: if it rings, change the room.
2. **Off**: fan, fridge if possible, air conditioner, notifications. Aeroplane mode.
3. **Distance**: a hand's width from thumb to little finger, a little beside the mouth, so that P and B do not blow into the microphone. The same distance all the time.
4. **Format**: the voice recorder in its best quality ("lossless" if it exists). Do not send it through chat apps.
5. **Before**: water, stand or sit straight, read everything aloud twice.
6. Record 5 seconds of silence first. It shows the noise of the room.
7. Speak to one person you know. A little slower than in conversation, and smile where the text is friendly.
8. **Mistake**: stop, breathe, repeat the *whole* sentence. Do not stop the recording.
9. Two complete takes, then one more of the first sentence.
10. Listen with earphones before leaving.

## بالعربي، تتبعت زي ما هي

> سجّل في أوضة صغيرة فيها فرش، والمروحة والتكييف مقفولين. خلّي الموبايل على بُعد شبر من بُقك وعلى جنب شوية. سيب ٥ ثواني سكوت في الأول. لو غلطت، عيد الجملة من أولها وكمّل من غير ما تقفل التسجيل. سجّل مرتين، واسمع بالسماعة قبل ما تبعت. ابعت الملف الأصلي كملف، مش رسالة صوتية.

## Reading copy

| In the script | In the reading copy |
|---|---|
| 120 جنيه | مية وعشرين جنيه |
| 9:30 | تسعة ونص |
| 25% | خمسة وعشرين في المية |
| QR | "كيو آر", or الكود: what customers say |
| example.com | "الموقع مكتوب على الشاشة": do not spell addresses |
| عدل السعر | عدّل السعر |

One sentence a line. `/` short pause, `//` long. Underline one word a sentence at most.

## Direction for the speaker

Say what to *do*, not what to feel: "as if you told the neighbour that the shop is open today", "end the sentence downwards", "the price slowly". One instruction a take. "More energy" produces shouting.

## Cleaning

`video.mjs voice` removes rumble below 80 Hz, lowers steady hiss, and sets loudness in two passes. It cannot remove echo, a second voice, clipping or a motorcycle: record again. Compare original and result at the same loudness; if the voice sounds like under water, the source was too noisy. The output is a new WAV; the original stays.

Cut out breaths only when they disturb. Gaps: keep a quarter of a second between sentences and fill long holes with the recorded silence of the room, not with nothing.

## If the voice is longer than the picture

First cut words. Then shorten gaps. Speed up at most by a few percent, and listen: Arabic consonants suffer early. If it still does not fit, the picture gets longer.

## Consent of the speaker

One written message is enough for a small project: "I agree that [business] uses my recorded voice for [videos], on [platforms], until [date]. It may / may not be cut. It may not be used to make an artificial voice." Save it, and enter the file name in the rights table. A professional speaker's price usually covers certain uses and a period: ask which.
