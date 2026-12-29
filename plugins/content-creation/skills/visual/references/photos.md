# Photos: real first

An ordinary true photo of the client's own product usually beats a beautiful foreign one, because it is the thing the customer will meet. This is judgement; the legal reason is not: the picture is a claim.

## What to ask the user for

- The product as it is sold, next to a window, three angles, plain background, one detail.
- The place when open, without recognisable guests.
- Hands doing the work.
- Original files. Pictures from chat apps are compressed.

How to photograph: `video`, `references/filming.md`.

## Is it the very thing?

Name covered, would a customer say it? A close-up of a wing isn't half a chicken, and meat without bones isn't chops. Lay all pictures of a set on one sheet, whole, beside their names, and compare cut, portion and sides with the text. A stock file's title is no proof. If none is true, ask for one or make the post without it.

## Allowed corrections

| Correction | Yes, when |
|---|---|
| Crop, straighten, brightness, white balance | the result looks more like reality |
| Remove dust, a crumb, a cable | it does not belong to the product |
| Replace the background | place and size are not part of the claim |
| Stronger colour | only to what the eye saw; compare with the real thing |
| Add ingredients, larger portion, remove a defect that is always there | never |

Rule: a customer holding the picture beside the product must not feel cheated.

## Free commands

- `video.mjs photo plate.jpg --ratio 4:5 --bright 8 --out plate-post.png` crops from the middle and lightens.
- `--grey` removes a colour cast by assuming that the picture averages to grey. It fails on pictures ruled by one colour, such as tomato soup. Compare and drop it if skin or plates turn blue.
- More control: GIMP or Krita (free, open source; the user edits by hand).

## Background removal

1. **Plain sheet**: photograph on one colour that the object does not contain, evenly lit, then
   `video.mjs cutout cup.png --key 0xF2F2F0 --near 12 --out cup-cut.png`. Raise `--near` step by step; holes inside the object mean it is too high. Good for solid objects; poor for hair, glass, steam and shadows.
2. **rembg**, a free program on the computer (Python), for normal backgrounds. Its **default model needs a paid licence for commercial use**: choose another by name. See `free-tools.md`.
3. Paint the mask by hand in GIMP.

Look at the edge on a dark *and* a light background. Add a soft contact shadow, or the object floats.

## Stock photos

They may show a mood, never the client's place, staff, dishes or customers. Unsplash, Pexels and Pixabay allow commercial use with conditions; people and brands in the picture may still have rights: `rights-and-labels.md`. Save the page address and the date on the day of download: photos disappear.

## Screenshots

- Real product, test account with invented names, current version, released features only.
- **Replace** names, phone numbers, addresses and order numbers in the data and take a new screenshot. Do not blur: it draws the eye, and one forgotten field is enough.
- Look at the browser's edges too: tabs, bookmarks, profile picture, address with a token, notifications.
- Do not repair the interface in the picture. Do not show an empty system with invented success ("1,248 orders") unless the picture says "sample data".
- Crop to the part that matters; a full screen on a phone is grey dust.
