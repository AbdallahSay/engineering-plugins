# Configuration, secrets and packages

### SX-22 Secret in the code
**Writes** a working connection string or key "to replace later". **Looks right** because it runs. **Breaks** when the repository is shared; history keeps it after the line is gone.
**Detect** `SECRET`, `PASSWORD`; `SECRET_FILE` in `check-diff`; a scanner over the history.
**Instead** read a named setting, stop at start-up if it is missing, put a placeholder in the example file.
**Control (2)** scanning before the push, on the server side as well. A writer can bypass [push protection](https://docs.github.com/en/code-security/concepts/secret-security/push-protection).

### SX-23 Secret sent to the browser
**Writes** `VITE_API_SECRET`, or a provider's SDK with `dangerouslyAllowBrowser: true`. **Looks right**: it is an "environment variable". **Breaks** because the value is in the published bundle.
**Detect** `PUBLIC_SECRET`, `KEY_IN_BROWSER`; search the built files for the first characters of the key.
**Instead** the server makes the call.
**Control (2)** the scan, and a search in the build output.

### SX-24 CORS opened to silence an error
**Writes** `AllowAnyOrigin()`, or reflects the caller's origin with credentials. **Looks right** because the red line disappears. **Breaks** by letting any site read signed-in answers.
**Detect** `CORS_ANY`.
**Instead** same origin through a proxy, or an exact list of origins.
**Control (3)** a request with a foreign `Origin` gets no permission header. Judgement.

### SX-25 Certificate check switched off
**Writes** `TrustServerCertificate=True`, `rejectUnauthorized: false`. **Looks right** because the connection works. **Breaks** when someone sits between the two and reads everything.
**Detect** `TLS_OFF`, also in settings files and container definitions.
**Instead** install the right certificate authority. A development setting stays in the development file.
**Control (2)** the scan over production settings.

### SX-26 Forwarded address believed from anyone
**Writes** `KnownProxies.Clear()` or `ASPNETCORE_FORWARDEDHEADERS_ENABLED=true` to end a redirect loop. **Looks right** because the loop ends. **Breaks** rate limits, audit records and the HTTPS decision, since any caller can write the header.
**Detect** `PROXY_ANY`; send a false `X-Forwarded-For`.
**Instead** name the proxy's address or network. Since the 8.0.17 and 9.0.6 updates, headers from unknown proxies are ignored ([change](https://learn.microsoft.com/en-us/aspnet/core/breaking-changes/8/forwarded-headers-unknown-proxies)), which is where most of these loops come from.
**Control (3)** abuse test 25.

### SX-27 Content policy loosened until the page works
**Writes** `'unsafe-inline' 'unsafe-eval' https:`. **Looks right**: a policy header exists. **Breaks** as no protection at all.
**Detect** `CSP_WEAK`; `check-headers` on the running page.
**Instead** a nonce or hash; fix the page's own inline code. Start in report-only.
**Control (2)** `check-headers` in the pipeline against a local run.

### SX-28 Development behaviour in production
**Writes** `debug=True`, the developer error page, `Problem(ex.Message)`, an open API explorer, `admin/admin`. **Looks right** while developing. **Breaks** by showing paths, queries and data.
**Detect** `DEBUG_ON`, `ERROR_TEXT`; start the published build and cause an error.
**Instead** a general message with a reference number; details in the log.
**Control (3)** "Errors reveal nothing", run in the Production environment.

### SX-29 Secrets and strangers' text in logs
**Writes** `console.log(req.body)`, or joins user text into a log line. **Looks right** for debugging. **Breaks** twice: passwords stay in the log service, and a line break in the text forges an entry.
**Detect** `SECRET_LOGGED`; sign in locally, then search the log for the password.
**Instead** structured fields chosen by name.
**Control (3)** a test that captures the log and looks for the secret. Judgement.

### SX-30 Invented or look-alike package
**Writes** `npm install` with a plausible name. **Looks right** because it follows the naming style. **Breaks** when someone has registered that name. In a [2024 study](https://arxiv.org/abs/2406.10279) at least 5.2% of the packages suggested by commercial models did not exist, and 43% of the invented names came back in all ten repetitions, so attackers can predict them. Newer models may differ.
**Detect** `NEW_PACKAGE` in `check-diff`. **Existing in the registry proves nothing**: follow the link from the project's own documentation.
**Instead** the platform's own feature or a package already in use; ask before adding one.
**Control (2)** lock file enforced in the build (`npm ci`, `dotnet restore --locked-mode`), and a person approves each new name.

### SX-31 Old, movable or unlocked version
**Writes** the version it remembers, `latest`, a Git address, or deletes the lock file to end a conflict. **Looks right** because it installs. **Breaks** through known holes, or a different package tomorrow.
**Detect** `PACKAGE_MOVABLE`, `LOCK_UNCHANGED`, `LOCK_DELETED`; `npm audit`, `dotnet list package --vulnerable --include-transitive`.
**Instead** the newest supported patch, checked today. A waiting period of some days for new releases (`min-release-age` in npm, on by default in current pnpm), with an exception for a security fix you need.
**Control (2)** the audit fails the build for reachable high findings.

### SX-32 Pipeline that runs a stranger's code
**Writes** `pull_request_target` with a checkout of the contributor's branch, `${{ github.event.issue.title }}` in a script, an action by tag, `write-all`. **Looks right** because the bot's comment works. **Breaks** as stolen tokens: that combination started a [2025 worm incident](https://posthog.com/blog/nov-24-shai-hulud-attack-post-mortem).
**Detect** `FORK_WORKFLOW`, `WORKFLOW_INPUT`, `ACTION_UNPINNED`, `WORKFLOW_RIGHTS`; `WORKFLOW` and `WORKFLOW_WRITE` in `check-diff`.
**Instead** `pull_request`, read-only rights, strangers' text through `env`, actions pinned to a full commit.
**Control (1)** repository setting: read-only token by default. [Documented](https://docs.github.com/en/actions/reference/security/secure-use).
