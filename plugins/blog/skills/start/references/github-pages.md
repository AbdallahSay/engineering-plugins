# GitHub Pages with Jekyll

Read at GitHub on 2026-12-29. Check again when something depends on it.

- A repository named `<account>.github.io` is served at that address. One per account. In a free account the repository must be public.
- Limits: site up to 1 GB, soft limits of 100 GB a month and ten builds an hour. Not for online shops or for commercial software as a service.
- Builds by itself after a push. GitHub now recommends Actions for building; the built-in way still works.
- Jekyll isn't officially supported on Windows. Without it, check the live page after the push, and say that this was the first look.
- `_posts/2027-01-10-latin-name.md`. With `permalink: /:title/` the address has no date, so an old article can be renewed at the same address.
- **An article dated later than the build isn't shown**, and there is no error on the page. Set `timezone`, write the zone in the date.
- Files that begin with `_` or `.` are not on the site, but they are **in the public repository**. Drafts belong in `.gitignore`.
- Text with `{{` or `{%` is read as a command, also inside code. Put `{% raw %}` and `{% endraw %}` around it.
- Useful and supported: `jekyll-seo-tag`, `jekyll-sitemap`, `jekyll-feed`.

## Search Console

The owner adds the address in Search Console and proves ownership, for example with the HTML file that Google gives. Keep the file: removing it ends the proof. Then hand in `sitemap.xml` once. Appearing in search takes days or weeks, or doesn't happen; nobody can promise it.
