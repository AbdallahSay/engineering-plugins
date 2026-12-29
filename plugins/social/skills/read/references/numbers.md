# What each number means

Names and menus differ by app and month. Read the small "i" beside the number in the app. Opened 2026-12-28; **[O]** official, **[J]** judgement.

| Number | Says | Does not say |
|---|---|---|
| **Reach** (accounts reached, viewers) | How many different accounts saw it. Instagram calls it estimated [O] | That they looked. A reel on the screen counts even if it did not play [S] |
| **Views** | How often it began to play or was shown | People. One person can give five |
| **Reach to non-followers** | Whether strangers see us | Whether they were buyers |
| **Stayed past the first seconds** | Whether opening and first picture hold | Whether the rest is good |
| **Watched to the end, average time** | Whether the promise was kept | Length matters: compare like with like |
| **Sends** | Somebody thought of somebody | Sometimes it is sent to laugh at |
| **Saves** | Useful later | That they return |
| **Profile visits** | Wanted more | Which piece brought them, always |
| **Follows** | Expect more like this | That they stay |
| **Likes** | Pleasant | Much else |
| **Messages, orders, bookings** | The reason for the page | The piece they saw before, unless you ask |

## Definitions that surprise

- **YouTube** counts a view at the moment a video starts, for all formats since 24 August 2026 (Shorts since 31 March 2025). "Engaged views" keeps the older meaning. From November 2026 public numbers also estimate people watching together on a television ([Help](https://support.google.com/youtube/answer/2991785?hl=en), [Shorts](https://support.google.com/youtube/answer/10059070?hl=en)) [O]. So do not compare views across those days: use engaged views.
- YouTube "Stayed to watch" is the share who stayed past the first seconds; "new viewers" watched the channel for the first time in the chosen period ([Help](https://support.google.com/youtube/answer/12220281?hl=en)) [O].
- **Instagram** "skip rate" is the share of first plays skipped within 3 seconds ([developers](https://developers.facebook.com/documentation/instagram-platform/reference/instagram-media/insights)) [O]. Low is good. Its reverse is close to `watched_3s_pct`, not identical: use one of the two and stay with it.
- Instagram's data for outside tools may be 48 hours late, does not split one post's reach into followers and others, and leaves out some follower figures under 100 followers ([developers](https://developers.facebook.com/documentation/instagram-platform/api-reference/instagram-user/insights)) [O]. The app may show the split for a post; take it from there by hand.
- An empty answer means "not available", not zero [O].

## The columns of the results file

`id, date, platform, format, read_on, reach` are needed. Add those you really have: `reach_nonfollowers`, `reach_followers`, `follows`, `sends`, `saves`, `comments`, `profile_visits`, `watched_3s_pct`, `watched_end_pct`, `topic`, `paid`, `test`, `variant`. "1.2K" is refused, because rounding hides small differences; open the post for the full figure.

## Limits used by the script

Under 5 posts of a kind: no usual. 5 to 9: a lead. 10 or more: a usual to compare with. Far above: three times the middle of the others, with at least five others. These limits are judgement. The luck test is arithmetic, but it assumes comparable posts: it cannot see that B was posted on the day of a match.

## Money and reach

Reach has its place: if nobody sees us, nothing else can be judged. Put one business number beside it: "How did you hear about us?" asked of every new customer, written as a tally. Links and sales: marketing `measure`.
