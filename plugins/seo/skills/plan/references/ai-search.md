# Visibility in AI answers

Checked in December 2026. This field changes monthly: reread the linked pages before giving advice that costs money.

## What Google documents

- AI Overviews and AI Mode draw on the normal index. A page must be indexed and allowed to show a snippet. The [optimization guide](https://developers.google.com/search/docs/fundamentals/ai-optimization-guide) says ordinary SEO is the work.
- The same guide says these are **not needed**: `llms.txt` or other AI files, special schema, cutting text into chunks, rewriting for machines, collecting artificial mentions.
- One question may be split into several searches behind the scenes. Do not build a page for each guess at them.
- Facts must be right and current, since they may be repeated without the page around them.

## Controls

| Want | Use | Note |
|---|---|---|
| Out of Google's AI features, still in Search | "Search generative AI" control in Search Console | per site; does not affect ranking or training |
| Not used for Gemini training and grounding outside Search | `Google-Extended` in robots.txt | does not remove from AI Overviews |
| One passage or page not quoted | `data-nosnippet`, `max-snippet`, `nosnippet` | also shortens normal snippets |
| Out of everything | `noindex`, crawlable | |

Source: [controls](https://developers.google.com/search/docs/fundamentals/gen-ai-controls). Common error: blocking `Google-Extended` and believing AI Overviews are off, or adding `nosnippet` for "protection" and losing normal snippets.

## Other companies' crawlers

| Purpose | Agents | If blocked |
|---|---|---|
| Search answers | `OAI-SearchBot`, `PerplexityBot`, `Claude-SearchBot`, `Bingbot` | not used as a source there, or less |
| Training | `GPTBot`, `ClaudeBot`, `Google-Extended` | search answers are not affected, by their documentation |
| Opening a page for a user | `ChatGPT-User`, `Perplexity-User`, `Claude-User` | OpenAI and Perplexity say robots.txt may not apply; Anthropic says it does |

Sources: [OpenAI](https://developers.openai.com/api/docs/bots), [Perplexity](https://docs.perplexity.ai/guides/bots), [Anthropic](https://support.claude.com/en/articles/8896518-does-anthropic-crawl-data-from-the-web-and-how-can-site-owners-block-the-crawler).

Allow or block is the owner's business decision: ask, do not choose. If the aim is to appear in answers but not to train models:

```text
User-agent: GPTBot
User-agent: ClaudeBot
User-agent: Google-Extended
Disallow: /

User-agent: *
Disallow: /admin/
```

Search agents fall under `*` here. A firewall or CDN bot rule can block them whatever this file says: read the server logs. robots.txt is a request, not access control; private data needs authorization.

## JavaScript

Google renders pages. A [2024 study by Vercel and MERJ](https://vercel.com/blog/the-rise-of-the-ai-crawler) saw no script execution from OpenAI, Anthropic, Perplexity or Meta crawlers. It is old and from one network, so treat it as a strong hint: content should be in the server HTML anyway.

## Bing and Copilot

Bing Webmaster Tools has an [AI Performance report](https://blogs.bing.com/webmaster/2026/2/Introducing-AI-Performance-in-Bing-Webmaster-Tools-Public-Preview/) with cited pages and the phrases used for grounding, and Bing [supports `data-nosnippet`](https://blogs.bing.com/webmaster/2025/10/Bing-Introduces-Support-for-the-data-nosnippet-HTML-Attribute/). It says near-identical pages [may be grouped and one chosen](https://blogs.bing.com/webmaster/2025/12/Does-Duplicate-Content-Hurt-SEO-and-AI-Search-Visibility/), possibly an outdated one.

## Fewer clicks: plan for it

In a [panel of 900 US adults](https://www.pewresearch.org/short-reads/2025/07/22/google-users-are-less-likely-to-click-on-links-when-an-ai-summary-appears-in-the-results/) (March 2025), people clicked a normal result in 8% of visits with an AI summary and 15% without, and a link inside the summary in 1%. This is observation, not proof of cause: summaries appear for other kinds of questions. For planning, prefer needs that end in an action (book, buy, visit, compare your prices) over definitions that a summary answers completely.

## Measuring

- Google: the generative AI report shows impressions, clicks and CTR by page, country, device and date, from 18 May 2026, without queries or positions. In the API it is `"scope": "generativeAi"`. → `seo:measure`
- Visits from assistants: referrers in analytics. Undercounted, since many arrive without one.
- Asking an assistant "do you know us?" a few times is an anecdote. Answers differ by run, account and place.

## Unproven: say so

No published evidence from the search companies supports: a "GEO score", an ideal answer length, FAQ blocks added for AI, statistics or quotes inserted to be cited, paid lists of "sources AI trusts". The often-quoted [GEO paper](https://arxiv.org/abs/2311.09735) tested its own engine and one product in 2023. In its tables, adding quotes and figures helped sources that were ranked low, and lowered the share of the source ranked first; adding keywords gave nothing. Text on a page that instructs AI systems is prompt injection, not optimisation: refuse.
