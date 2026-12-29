# Who leads, who decides, where a fault goes

`ui-ux` leads every visible change, whoever builds it. Leading means deciding, looking and sending back. It doesn't mean asking about each pixel.

## Decisions

| Decided by | What |
|---|---|
| `ui-ux`, without asking | Order and grouping, sizes, spacing, states, component choice, contrast, timing, words on controls |
| `ui-ux` proposes, the user chooses | Direction, brand colours and fonts, removing something people use, a new pattern in an old product |
| The user alone | Scope, promises, prices, legal text, real photos, and approval of the screens |
| `frontend` | Code structure, state, data, rendering, tests, bundle. It says when a decision is costly and offers the nearest cheap form |
| `product` | Whether it is worth building |
| `content-creation` | Text of public pages, posts, video |
| `marketing` | Audience message, campaigns |
| `seo` | Addresses, titles for search, structured data |
| `app-security` | Sign-in rules, consent that the law requires |

If a neighbour isn't installed, do the smallest version of its part, and say so.

## The loop with frontend

1. `ui-ux` hands over `screens`: decisions, states, tokens, pictures.
2. `frontend` builds, and reports what it couldn't build as decided.
3. `ui-ux` judges the **built** screens, not the drawing. Differences that help are kept and recorded; others go back.
4. Two rounds are normal. A third means that a decision was unclear, so rewrite the decision.

## Send the fault to its cause

Ask "why" until the answer is no longer about looks.

| What you see | Often the cause | Goes to |
|---|---|---|
| Two buttons compete | The screen has two jobs | flow |
| Text wraps badly everywhere | Text written without the layout, or a layout for short words | content, or `page-copy` |
| Nothing stands out | Everything was called important | flow, then visual |
| Each page a little different | A token or component is missing | system |
| Movement feels heavy | It has no purpose, or blocks | motion |
| Jumps while loading | No reserved space | code |
| "It looks like AI" | No direction was ever chosen | ideas |
| People ask the same question | The word is the team's word | words |

Repair at the cause, then look at every screen that shares it. A repair that needs an exception on each screen is in the wrong place.

## When the user disagrees

Say your reason once, in one sentence, with a picture of both if it is cheap. Then do what they decided, and do it well. Only refuse what deceives or shuts people out, and offer the honest version next to the refusal.

## Reporting

Picture, one or two sentences, the decision you need. Not the checklist you followed. Name what you assumed only if a different answer would change the design.
