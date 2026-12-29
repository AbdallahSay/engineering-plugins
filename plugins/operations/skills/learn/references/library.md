# Library

Links checked on 2026-12-28. ★ = start here. † = **not studied**: the page exists and its title was confirmed, but nothing in this plugin comes from it. What was read, and what it changed: [sources](sources.md).

## Whole field
- ★ [Site Reliability Engineering](https://sre.google/sre-book/table-of-contents/) and [the workbook](https://sre.google/workbook/table-of-contents/), Google: free online. Begin with the chapters on monitoring and data integrity; read with a small team's eyes
- [Lessons from twenty years of SRE](https://sre.google/resources/practices-and-processes/twenty-years-of-sre-lessons-learned/): eleven short lessons
- [Choose boring technology](https://mcfunley.com/choose-boring-technology), Dan McKinley †: why each new part costs
- Slides: [The smallest possible SRE team](https://www.usenix.org/sites/default/files/conference/protected-files/srecon20americas_slides_thomas.pdf), Zach Thomas: written for a team of your size
- [Twelve-factor app](https://12factor.net/): settings, logs, quick stop. Old but clear

## Releases
- ★ [Shipping software should not be scary](https://charity.wtf/2018/08/19/shipping-software-should-not-be-scary/), Charity Majors
- [Ensuring rollback safety](https://aws.amazon.com/builders-library/ensuring-rollback-safety-during-deployments/), AWS: the two-step change
- [How Stack Overflow deployed in 2016](https://nickcraver.com/blog/2016/05/03/stack-overflow-how-we-do-deployment-2016-edition/), Nick Craver: a real .NET pipeline, simple and quick
- [Canarying releases](https://sre.google/workbook/canarying-releases/) †

## Server
- ★ [systemd.service](https://www.freedesktop.org/software/systemd/man/latest/systemd.service.html) and [systemd.exec](https://www.freedesktop.org/software/systemd/man/latest/systemd.exec.html): the manual, for the installed version
- [Nginx documentation](https://nginx.org/en/docs/) · [Controlling Nginx](https://nginx.org/en/docs/control.html)
- [Ubuntu Server documentation](https://ubuntu.com/server/docs/)
- [Let's Encrypt documentation](https://letsencrypt.org/docs/) · [Certbot](https://eff-certbot.readthedocs.io/en/stable/using.html)
- [Host ASP.NET Core on Linux with Nginx](https://learn.microsoft.com/en-us/aspnet/core/host-and-deploy/linux-nginx)
- [Docker: building best practices](https://docs.docker.com/build/building/best-practices/) · [Compose in production](https://docs.docker.com/compose/how-tos/production/)

## CI/CD
- ★ [GitHub: secure use](https://docs.github.com/en/actions/reference/security/secure-use)
- [OWASP Top 10 CI/CD risks](https://owasp.org/www-project-top-10-ci-cd-security-risks/)
- Tools: [actionlint](https://github.com/rhysd/actionlint) · [zizmor](https://docs.zizmor.sh/)

## Monitoring
- ★ [My philosophy on alerting](https://docs.google.com/document/d/199PqyG3UsyXlwieHaqbGiWVa8eMWi8zzAn0YfcApr8Q/), Rob Ewaschuk
- [Implementing health checks](https://aws.amazon.com/builders-library/implementing-health-checks/), AWS
- [OpenTelemetry](https://opentelemetry.io/docs/) · [with .NET](https://learn.microsoft.com/en-us/dotnet/core/diagnostics/observability-with-otel)

## Backup
- ★ [Data integrity](https://sre.google/sre-book/data-integrity/), Google
- [GitLab, 31 January 2017](https://about.gitlab.com/blog/postmortem-of-database-outage-of-january-31/): five backup ways, none ready. Read it before writing a plan
- [restic](https://restic.readthedocs.io/en/stable/)

## Incidents
- ★ [How complex systems fail](https://how.complexsystems.fail/), Richard Cook: short, worth a second reading each year
- [Reading postmortems](https://danluu.com/postmortem-lessons/) and [a collection of them](https://github.com/danluu/post-mortems), Dan Luu
- [Cloudflare, November 2025](https://blog.cloudflare.com/18-november-2025-outage/) · [Meta, October 2021](https://engineering.fb.com/2021/10/05/networking-traffic/outage-details/) · [Atlassian, April 2022](https://www.atlassian.com/blog/atlassian-engineering/post-incident-review-april-2022-outage) · [Slack, February 2022](https://slack.engineering/slacks-incident-on-2-22-22/) †
- Talk with transcript: [How many is too much?](https://www.infoq.com/presentations/incident-command-system/), Laura Maguire, on the cost of coordination

## Videos
- [SLIs, SLOs, SLAs, oh my!](https://www.youtube.com/watch?v=tEylFyxbDLE), Google Cloud Tech †

## بالعربي
- ★ [شرح الـ Reverse Proxy مع أمثلة Nginx](https://ammar.dev/reverse-proxy-explaination-with-examples/)، عمار الخوالده: مقال واضح للمفهوم. الأمثلة مبسطة، فراجع الـ headers من هنا قبل الإنتاج
- [قسم DevOps في أكاديمية حسوب](https://academy.hsoub.com/devops/) †: مقالات كثيرة، وبعضها قديم، فانظر للتاريخ والإصدار
- فيديو: [إنشاء خدمة systemd](https://www.youtube.com/watch?v=8nfo5m5Tg2o) † · [تشغيل الحاويات تلقائيًا مع systemd](https://www.youtube.com/watch?v=4KVqtbgLiWk) † · [الخدمات في لينكس](https://www.youtube.com/watch?v=zI4fuiQESrk) †
- [دورة Prometheus وGrafana بالعربية](https://devopsarea.com/course-details/Monitoring-using-Prometheus-Grafana-in-Arabic) †

Good Arabic material on restore drills and incident review was not found in our searches; explain those topics yourself, from the English sources.
