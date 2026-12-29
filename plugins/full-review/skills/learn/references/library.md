# Library

Links checked on 2026-12-28. ★ = start here. † = **not studied**: found by search, only title and channel confirmed, nothing in this plugin comes from it. What was read, and what it changed: `sources.md`.

## Code review

- ★ [Google's code review guide](https://google.github.io/eng-practices/review/): for reviewers and authors; begin with [what to look for](https://google.github.io/eng-practices/review/reviewer/looking-for.html) and [small changes](https://google.github.io/eng-practices/review/developer/small-cls.html)
- [Software Engineering at Google, chapter 9](https://abseil.io/resources/swe-book/html/ch09.html): why review exists besides finding bugs
- [Conventional Comments](https://conventionalcomments.org/): labels that show whether a remark blocks
- Studies: [Google case study](https://research.google/pubs/modern-code-review-a-case-study-at-google/) (not studied) · [Microsoft: expectations and outcomes](https://www.microsoft.com/en-us/research/publication/expectations-outcomes-and-challenges-of-modern-code-review/) · [SmartBear's summary](https://smartbear.com/learn/code-review/best-practices-for-peer-code-review/) (vendor)
- [OWASP Code Review Guide](https://owasp.org/www-project-code-review-guide/): the security side (not studied)
- Video: [Code Review Best Practices, JetBrains](https://www.youtube.com/watch?v=a9_0UUUNt-Y) †

## AI-written code and claims

- ★ [Claude Code best practices](https://code.claude.com/docs/en/best-practices): evidence, fresh reviewers
- [Patches that pass the benchmark but not the project's tests](https://arxiv.org/abs/2503.15223) · [ImpossibleBench: passing tests by shortcuts](https://arxiv.org/abs/2510.20270)
- [Maintainers' view of AI patches that pass, METR](https://metr.org/notes/2026-03-10-many-swe-bench-passing-prs-would-not-be-merged-into-main/)
- [Invented package names](https://arxiv.org/abs/2406.10279) · [Sycophancy](https://arxiv.org/abs/2310.13548) · [Limits of self-correction](https://arxiv.org/abs/2310.01798)
- [Felt faster, was slower](https://arxiv.org/abs/2507.09089): a small trial with experienced developers in 2025; read its limits

## Blind spots

- ★ [Awesome Falsehoods](https://github.com/kdeldycke/awesome-falsehood): wrong assumptions about names, time, addresses, money
- [Personal names around the world, W3C](https://www.w3.org/International/questions/qa-personal-names) · [Mixed direction text, W3C](https://www.w3.org/International/articles/inline-bidi-markup/) · [Unicode bidirectional algorithm](https://unicode.org/reports/tr9/)
- [Simple testing can prevent most critical failures](https://www.usenix.org/conference/osdi14/technical-sessions/presentation/yuan)
- [How complex systems fail](https://how.complexsystems.fail/): a few pages, worth reading yearly
- Video: [Time zones, Computerphile](https://www.youtube.com/watch?v=-5wpm-gesOY) †
- Book: [The Checklist Manifesto, Atul Gawande](https://atulgawande.com/book/the-checklist-manifesto/): when lists help and why short ones win

## Release

- ★ [Launch checklist, Google SRE](https://sre.google/sre-book/launch-checklist/) and [reliable launches](https://sre.google/sre-book/reliable-product-launches/)
- [Parallel change](https://martinfowler.com/bliki/ParallelChange.html), [canary release](https://martinfowler.com/bliki/CanaryRelease.html), [feature toggles](https://martinfowler.com/articles/feature-toggles.html): Martin Fowler's site
- [Hands-off deployments, AWS](https://aws.amazon.com/builders-library/automating-safe-hands-off-deployments/) · [Rollback safety, AWS](https://builder.aws.com/content/3F04j2yRAAMBuPSPs50xwXZqg01/ensuring-rollback-safety-during-deployments) · [DORA capabilities](https://dora.dev/capabilities/)
- Videos: [Zero-downtime migrations, Red Hat Developer](https://www.youtube.com/watch?v=3mj6Ni7sRN4) † · [Testing in production, InfoQ](https://www.youtube.com/watch?v=z-ATZTUgaAo) †

## Incidents

- ★ [Postmortem culture, SRE workbook](https://sre.google/workbook/postmortem-culture/): a poor and a good example side by side
- [Incident response guide, PagerDuty](https://docs.pagerduty.com/ops-guides/incident-response-guide) · [templates, Atlassian](https://www.atlassian.com/incident-management/postmortem/templates)
- Read real ones: [GitLab 2017](https://about.gitlab.com/blog/postmortem-of-database-outage-of-january-31/) · [Cloudflare 2019](https://blog.cloudflare.com/details-of-the-cloudflare-outage-on-july-2-2019/) and [2025](https://blog.cloudflare.com/18-november-2025-outage/) · [Knight Capital, regulator's order](https://www.sec.gov/files/litigation/admin/2013/34-70694.pdf) · [collection](https://github.com/danluu/post-mortems)
- Videos: [Dev deletes entire production database, Kevin Fang](https://www.youtube.com/watch?v=tLdRBsuvVKc) † · [How your systems keep running, John Allspaw](https://www.youtube.com/watch?v=xA5U85LSk0M) †

## Repository health

- ★ [Code as a crime scene, Adam Tornhill](https://adamtornhill.com/articles/crimescene/codeascrimescene.htm) and his [GOTO 2016 talk](https://www.youtube.com/watch?v=7FApEq8wum4) †
- [OpenSSF Scorecard](https://github.com/ossf/scorecard): automatic checks of a repository's security habits
- [endoflife.date](https://endoflife.date/): support dates by product

## Licences and privacy

- ★ [Choose a licence, comparison table](https://choosealicense.com/appendix/) · [SPDX list](https://spdx.org/licenses/) · [GPL questions](https://www.gnu.org/licenses/gpl-faq.html)
- [GDPR text by article](https://gdpr-info.eu/) · [EDPB guidelines](https://www.edpb.europa.eu/our-work-tools/general-guidance/guidelines-recommendations-best-practices_en)
- Video: [Open source licences in 11 minutes](https://www.youtube.com/watch?v=SX1VtT2rKs8) †

## بالعربي

- مراجعة الكود: [Code Reviews، Mohamed Elsherif](https://www.youtube.com/watch?v=ovSGK5Zpx1g) † · [Ahmed Nagdy](https://www.youtube.com/watch?v=GBSwPHFM-tY) †
- النشر من غير توقف: [Blue Green Deployment، Ibraheem Osama](https://www.youtube.com/watch?v=U8AisnkBxIo) † · [استراتيجيات النشر، Tech with Ahmed](https://www.youtube.com/watch?v=UfiBK7GdXPU) † · [Expand & Contract، Maro Code](https://www.youtube.com/watch?v=Wj4pNTjMTbQ) †
- النسخ الاحتياطي والاسترجاع: [Ahmed Mohamed](https://www.youtube.com/watch?v=MLC0PmZ5vrM) †
- المراقبة: [Monitoring & Observability، Ahmed Elemam](https://www.youtube.com/watch?v=iNO1bNaYAAU) †
- قانون حماية البيانات: [أسئلة وأجوبة مركز حماية البيانات في مصر](https://pdpc.gov.eg/faq) · [اللائحة التنفيذية السعودية](https://www.uqn.gov.sa/details?p=23595) · فيديو [iExperts](https://www.youtube.com/watch?v=uLJ-MdvJ83k) †
