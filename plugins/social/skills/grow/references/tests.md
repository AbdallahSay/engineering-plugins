# One thing at a time

## The test card, written first

```
Name:            opening
Question:        do more strangers stay if the result is shown first?
Differs:         first 3 seconds only (A question, B result)
Stays the same:  topic group, length, format, page, part of the week
Deciding number: watched_3s_pct
Pieces:          4 A and 4 B, alternating
Read:            each on its 7th day
If B wins:       four new pieces with the result first
If unclear:      keep the easier one, test the topic
```

In the results file these are the columns `test` and `variant`. Then: `node "${CLAUDE_PLUGIN_ROOT}/scripts/results.mjs" test posts.csv opening --metric watched_3s_pct`.

**Why four?** With three on each side, the clearest possible result still happens by luck one time in ten. With four, one in thirty-five. That is arithmetic, not opinion. Four finds only big gaps. A small page looks for big gaps.

**Alternate A and B.** All A in one week and all B in the next compares two weeks.

## What to test, in this order [judgement]

| Order | Thing | Two truly different versions |
|---|---|---|
| 1 | Topic | the buyer's problem / the making |
| 2 | Opening | a question / the result already on screen |
| 3 | Format | one filmed scene / carousel with the same steps |
| 4 | Length | 12 seconds / 35 seconds of the same idea |
| 5 | Cover | the thing alone / one big line |
| 6 | Last line | "next: how we cut it" / nothing |
| later | Day and hour | only when the rest is steady |

Topic comes first, because no opening saves something nobody wants to know. Two wordings of the same idea are not a test.

## Trial with strangers

Instagram's trial reels are shown to people who do not follow you. First numbers come after about a day, and it can share automatically by views in the first 72 hours ([Instagram, 2024](https://creators.instagram.com/blog/instagram-trial-reels)). Turn the automatic sharing off unless the owner said yes to it: it publishes to followers later, without anybody pressing a button. Compare trials only with trials.

Paid tests: `paid-media`, or marketing `ads`.

## After the result

| Result | Do |
|---|---|
| Ahead once | Repeat with new pieces. The first win is often partly luck |
| Ahead twice | Becomes a habit of the page. Test something else |
| Not clear | Keep the cheaper one |
| Behind | Stop, write why you had believed in it |
| Differs in more than one thing | You know that, not why |

Many tests produce a false winner now and then. Whoever compares eight numbers finds one that "won": decide on the number before you look.
