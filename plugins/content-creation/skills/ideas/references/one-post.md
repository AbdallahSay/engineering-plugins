# One post, one sitting

For a small business that wants one piece now, not a campaign.

1. **Ask once**, only what is missing: what exactly, price, area, how to order, a real photo of this very thing, and what people ask before they order.
2. **Claims file with three lines:** price, area, time (`${CLAUDE_PLUGIN_ROOT}/assets/claims-and-rights.md`). The owner's dated word is enough for these. "500 customers" needs the list behind it.
3. **Write one post**, not three versions. First line: the moment or question the buyer knows. Then the thing, the price, how to order. Under sixty words.
4. **Picture:** the real photo, the thing large, price readable at phone size. No photo: ask for one and say how (by the window, close, plain table). Do not generate food or goods the buyer will not receive.
5. **Run** `node "${CLAUDE_PLUGIN_ROOT}/scripts/check-text.mjs" <post.md> --claims <file>`, read it aloud, look at it for one second.
6. **Give the post first**, then at most three lines: what was guessed, what is needed, what to approve.

You do not need `references/angles.md` or the other skills for this. Load `arabic` only if the owner's own words are not enough to copy the tone. Several pieces, a video or a page: go back to the steps of this skill.
