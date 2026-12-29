# Layouts for posts, carousels and covers

Basis: judgement, except linked facts. A brand's own rules win.

## One image, one job

Decide what the eye does: **first** (the point), **second** (proof or picture), **third** (action). If two things have the same size, neither is first.

| Kind | Words in the image | Main element |
|---|---|---|
| Statement | 4–12 | the sentence |
| Photo with a line | 0–8 | the photo |
| Before / after | 2 labels, 1 line | equal halves |
| List or steps | up to 35 | numbers and short lines |
| Real screen | 1 line | screenshot, enlarged to the relevant part |
| Cover or thumbnail | 2–5 | one object or word |

A long text belongs in the caption.

## Sizes and space, on a canvas 1080 wide

- Title 90–130 px, body 44–56, smallest 32. A phone shows the picture at about a third: 28 px becomes about 9. `render.mjs` reports text under 28.
- Margin at least 80. Feeds and profile grids may crop the edges: keep words out of the outer tenth, and look at the grid preview.
- 4:5 (1080×1350) for feeds, 9:16 for stories and reels, 1:1 only if asked. Check the platform's current format.
- Contrast: at least 4.5:1 for body, 3:1 for large text ([WCAG](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html)). Over a photo use a plain area or a solid band, not a shadow.
- Two fonts, two weights. Space separates better than boxes.

## Arabic

- Set `lang="ar" dir="rtl"`. Align to the right, or centre short lines; a paragraph is never centred.
- Line height 1.35 for titles, 1.6 or more for text. Letter spacing 0, no italics.
- Mirror the direction of the story: "before" on the right, "after" on the left; arrows point left. Do not mirror logos, photos, clocks or the play sign.
- Isolate prices, phone numbers and Latin names with `<bdi>`.

## What makes it look generated

- Purple-to-blue gradient, glass cards, floating 3D shapes, a rocket.
- Every slide: small coloured label, title, three icons in circles.
- Emoji instead of pictures. Rounded box around everything, thin line at one side.
- Same centred arrangement for each post.
- Stock people laughing at a laptop.

Repair it by starting from the content: a price change is a crossed-out number at 300 px; "sold out" is an empty plate; a list of hours is a table. Take one strong idea and leave out the ornaments.

## Set of posts

Keep constant: margin, fonts, colours, place of the name. Vary: scale, crop, picture or type, position of the main element. Put all of them side by side before delivery: they should look related and be told apart.

## Carousel

Slide 1 readable at thumbnail size. Same margins on every slide, or text jumps when swiping. A picture that continues over the edge only after a test in the app. Files are numbered `-01`, `-02`; `check-media.mjs` compares their ratios.

## Cover of a video

Choose a real frame of the video, sharp, with a face or object. Up to five words, saying what is inside, not a different promise (CC-01). The app may put the title or time over the lower edge, and crop to another ratio in the grid.

## Before you call it done

1. Reduce it to 360 px wide: can you read everything?
2. Look for two seconds and close it: what stays? It should be the message.
3. Grey version: is the order still clear?
4. Read each word in the *image*, not in the HTML.
5. Put it between two competitors' posts: whose is it?
