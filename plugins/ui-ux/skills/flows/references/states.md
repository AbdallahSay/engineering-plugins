# States: the screens nobody drew

Most of a product's life isn't the perfect picture. Fill this table before drawing.

| State | Question it must answer | Common failure |
|---|---|---|
| Loading | Is something happening? | Blank page, or a flash of "no results" |
| Empty, first time | What is this, what do I do first? | "No data" |
| Empty, after search | Was it me? How do I widen it? | Same text as first time |
| Partly loaded | What is missing? | Looks complete |
| Error, theirs | What must I change? | "Invalid input" |
| Error, ours | Is my work safe? Can I try again? | Shown as empty |
| Offline or slow | Did it go through? | Second tap, second order |
| No permission | Who can give it? | Broken page |
| Success | What changed? | A message that vanishes unread |
| Busy, many | Where is mine? | Endless list |
| Disabled | Why, and how does it open? | Grey button, silence |
| Changed elsewhere | Whose version wins? | Silent overwrite |

Not every screen has all twelve. Strike out a line with a reason, not by forgetting.

## Loading

- Under about a tenth of a second nothing is needed. Up to a second people notice but follow. Around ten seconds attention is gone ([NN/g on response times](https://www.nngroup.com/articles/response-times-3-important-limits/)).
- Show a waiting sign only after a short delay, about 300 ms, then keep it long enough not to flash.
- One grey shape that matches the coming layout, never a different one.
- Old content stays while new content loads. Say that it is being refreshed.
- Long work shows progress and can continue in the background.

## Empty

First time: one sentence on what will appear here, one action to begin. NN/g describes empty states as a place to show status, teach, and lead into key tasks ([article](https://www.nngroup.com/articles/empty-state-interface-design/)).

After a search: repeat the words searched, offer to clear one filter.

## Actions

- Answer the press at once, then say what is happening on the button itself: "Saving".
- Prefer undo. Keep it long enough to read. The change is also visible in place.
- Ask before deleting only if it can't be restored. Name the thing and the result on the button: "Delete 12 dishes".
- Two taps make one order. The server guarantees it, the button shows it. → `frontend`

## Draw them

Give `frontend` the states with real words, not a note "handle errors". Photograph each one after building. A state that can't be reached for a picture probably wasn't built.
