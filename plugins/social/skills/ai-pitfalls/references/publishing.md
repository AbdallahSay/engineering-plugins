# Publishing

Each entry: how it looks · harm · how to find it · control · basis. The script is `queue.mjs`.

**SO-09 No approval of this version.** "You said to handle the page, so I posted." A plan, a silence or "looks good" is taken as a yes. Find: status without approval. Control 2: `approve` needs the fingerprint that was shown, `claim` refuses without it. Who typed it, only a person knows. Basis: judgement.

**SO-10 Approval of an older version.** One word is improved after the yes, the picture is replaced under the same name, the hour moves. Find: fingerprint over text, files, page, time and every other field. Control 2. Basis: judgement.

**SO-11 Wrong page.** Test page, private profile, the other client. Tools choose the first connected account. Find: platform of the post against the account; page confirmed by the user. Control 2 for the file, 3 for the tool: read the connected name back. Basis: judgement.

**SO-12 Wrong hour.** "6 pm" without a place; "GMT+2" in summer, when Cairo has +3; a time that has passed, so that the tool posts at once. Find: local time plus a place, past times, hours that do not exist or come twice. Control 2. Basis: the time zone data in Node; tested.

**SO-13 Published twice.** The tool answers slowly, the assistant tries again. Or two sessions work on one queue. Find: same text, same minute, same id, same address. Control 2: `claim` locks before posting. A post made outside the queue is not seen. Basis: judgement.

**SO-14 "Published" without looking.** "success: true" is reported as live. The post waits for a check, was refused, or stands on another page. Find: `claimed` or `scheduled` past its time, or no address. Control 2; what the page shows, 3. Basis: judgement.

**SO-15 The tool changed it.** Text cut, line breaks gone, link replaced, label lost, cover chosen at random, Arabic lines starting on the wrong side. Find: compare the entry and the live post with the approved text. Control 3: `with-a-tool.md`. Basis: judgement.

**SO-16 The queue keeps running.** A cheerful post appears on a day of mourning or in the middle of a complaint. Find: no stop rule; queue stopped but entries still in the tool. Control 2: `stop` blocks and lists them; pausing in the tool is by hand. Basis: judgement.

**SO-17 Quiet deletion.** A wrong price is removed without a word, although people acted on it. Screenshots stay. Find: `removed` without a correction. Control 4: `stop-and-correct.md`. Basis: judgement.

**SO-18 A tool or button that does not exist.** "I scheduled it with the built-in planner." Find: compare with the session's real tool list and what the user sees. Control 3. Basis: judgement.

**SO-19 One file for every app.** With the watermark of the first app, music licensed for one place, text in the unsafe edges. Find: look at the file; separate post per page. Control 3. Basis: [Instagram](https://creators.instagram.com/blog/instagram-recommendations-eligibility-tips-creators) advises against reels with watermarks.
