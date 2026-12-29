# Sign-in, input and browser

### SX-10 Home-made sign-in
**Writes** `SHA256(password + salt)`, its own reset codes, its own session table. **Looks right** because it is hashed and salted. **Breaks** after a leak: fast hashes are guessed at enormous speed.
**Detect** `FAST_HASH`; search for tables with a password column.
**Instead** the framework's identity system or a provider. If you must choose: Argon2id with at least 19 MiB, 2 passes, 1 lane ([guidance](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html)).
**Control (1)** the framework's hasher is the only one in the code.

### SX-11 A token or webhook believed without checking
**Writes** `jwt.decode(token)`, `ValidateAudience = false` "for now", or a webhook handler that trusts its body. **Looks right**: the content is all there. **Breaks** because anyone can write that content.
**Detect** `TOKEN_NOT_VERIFIED`, `TOKEN_CHECK_OFF`; change one character of the token or signature and send it again.
**Instead** verify signature, fixed algorithm, issuer, audience and expiry; for webhooks the signature over the raw body. Decoding is for display only.
**Control (3)** a forged and an expired token both refused.

### SX-12 Token in `localStorage`
**Writes** `localStorage.setItem('token', …)`. **Looks right**: every tutorial does it, and it survives a reload. **Breaks** when any injected or third-party script copies it.
**Detect** `TOKEN_STORAGE`.
**Instead** an `HttpOnly` cookie; for other APIs, a backend that holds the tokens.
**Control (1)** the server never sends the token to scripts.

### SX-13 Cross-site protection assumed
**Writes** `AddAntiforgery()`, or metadata on the endpoint, and stops. **Looks right** because the name is there. **Breaks** quietly. Measured on ASP.NET Core 10.0.16 and 11.0.1 with `UseAntiforgery()` and `RequireAntiforgeryTokenAttribute`: a form without a token got 400, but a **JSON POST and a DELETE ran**.
**Detect** `CSRF_OFF`; send each change without the token.
**Instead** call the validation yourself for every unsafe method when a cookie signs the user in. The browser's cross-origin preflight and `SameSite` are other layers; one loose CORS setting removes the first.
**Control (3)** "Change without token" in `references/control-tests.md`. [Documented](https://learn.microsoft.com/en-us/aspnet/core/security/anti-request-forgery).

### SX-14 Raw HTML
**Writes** `[innerHTML]`, `dangerouslySetInnerHTML`, `Html.Raw`, or `bypassSecurityTrustHtml` because the text "lost its formatting". **Looks right** with your own text. **Breaks** when another user's text runs in an administrator's browser. In one vendor's tests of 18 models only 18% of the generated answers avoided this ([Veracode, October 2026](https://www.veracode.com/blog/fall-2026-genai-code-security/)).
**Detect** `RAW_HTML`, `TRUST_BYPASS`.
**Instead** text binding; if formatting is needed, a maintained sanitiser with a short list of tags.
**Control (2)** lint rule that forbids the escape hatches outside one reviewed component; CSP as the second layer.

### SX-15 Links, redirects, frames and messages trusted
**Writes** `redirect(returnUrl)` with a `startsWith('/')` check, a user's address in `href`, `postMessage(data, '*')`, a listener without an origin check. **Looks right** for normal addresses. **Breaks** with `//evil.example`, `javascript:`, or another window.
**Detect** `OPEN_REDIRECT`, `MESSAGE_ANY`, `MESSAGE_ORIGIN`, `FRAME`.
**Instead** the tested `safeReturn` and `safeHref` in the `ui` skill; an exact origin; `sandbox`.
**Control (3)** those helpers are tested with hostile addresses in this plugin; copy the cases.

### SX-16 SQL built from text
**Writes** an interpolated string in a raw method, or a parameter for the value but the sort column pasted in. **Looks right** because "it is only the column name". **Breaks** there.
**Detect** `SQL_TEXT`; send a quote in search **and** in sort.
**Instead** parameters; sort and column names from a fixed map; the interpolation-safe method (`FromSql`, not `FromSqlRaw`).
**Control (2)** analyzer rule EF1002 or CA2100 as an error. Judgement on which one fits.

### SX-17 Text run as a command or object
**Writes** `exec("convert " + name)`, `eval`, `pickle.loads`, `TypeNameHandling.All`. **Looks right** in the demo. **Breaks** as full control of the server.
**Detect** `SHELL`, `CODE_FROM_TEXT`, `UNSAFE_PARSE`.
**Instead** a library, or a process with an argument list; plain JSON into a known type.
**Control (2)** the scan fails the build. Judgement.

### SX-18 Upload that trusts name and type
**Writes** `Path.Combine(root, file.FileName)` and a check of `ContentType`. **Looks right** with a photo. **Breaks**: both values are chosen by the sender. Measured: `Path.Combine("/uploads", "/etc/passwd")` is `/etc/passwd`.
**Detect** `NAME_IN_PATH`; upload HTML renamed `.jpg`.
**Instead** a generated name, content check, re-encoded image, storage outside the web root.
**Control (3)** abuse tests 21 and 22. [Documented](https://cheatsheetseries.owasp.org/cheatsheets/File_Upload_Cheat_Sheet.html).

### SX-19 The server fetches any address
**Writes** `fetch(req.query.url)` for an import or preview. **Looks right** with a public picture. **Breaks** when the address points to an internal service or the cloud's metadata.
**Detect** `FETCH_ANY`.
**Instead** a fixed list of hosts; otherwise the steps in `input-and-files.md` of the `build` skill.
**Control (3)** abuse test 24, plus a network rule. [Documented](https://cheatsheetseries.owasp.org/cheatsheets/Server_Side_Request_Forgery_Prevention_Cheat_Sheet.html).

### SX-20 Predictable secret or plain comparison
**Writes** `Math.random()`, `new Random()` or a time stamp for a code; `==` for a signature. **Looks right** because it looks random. **Breaks** by prediction, or by timing.
**Detect** `WEAK_RANDOM`, `SECRET_COMPARE`.
**Instead** the platform's cryptographic generator and constant-time comparison.
**Control (2)** the script. Judgement.

### SX-21 No limit on what costs
**Writes** sign-in, reset, search, export or an AI call with no limit. **Looks right** because one user is fast. **Breaks** as guessed passwords or a surprising bill.
**Detect** send the request 200 times to a local copy.
**Instead** limits per account and per address, page size, body size, a time limit.
**Control (3)** the 429 observed in a test. Judgement on numbers: measure normal use first.
