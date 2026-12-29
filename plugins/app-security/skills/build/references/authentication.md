# Authentication and sessions

Use the framework or an identity provider. Don't write password storage, token formats or reset flows by hand.

## Choosing

| Client | Default |
| --- | --- |
| Browser app with its own backend | Server session in an `HttpOnly`, `Secure`, `SameSite` cookie |
| Browser app calling other APIs | Backend-for-frontend holds the tokens; the browser holds only the cookie |
| Mobile or desktop | OAuth authorization code with PKCE; tokens in the system's secure storage |
| Service to service | Workload identity or short-lived tokens; one credential per service |

## Passwords and sign-in

- Breached passwords refused, long ones and paste allowed, no composition rules, no forced periodic change. NIST asks for at least 15 characters when the password stands alone, 8 with a second factor ([SP 800-63B-4](https://pages.nist.gov/800-63-4/sp800-63b.html)).
- Same message and similar timing for an unknown account and a wrong password.
- Limit by address **and** by account. Hard lockout lets anyone lock a victim out, so prefer increasing delays or keep lockout short and alert on it.
- Many users share one address on mobile networks and office Wi-Fi. Put a tight limit on the attempt itself, and a looser one on harmless calls such as "who am I".
- Multi-factor for admins from the first day. Passkeys resist phishing; SMS is the weakest option.

## Sessions

- New session identifier at sign-in; server-side invalidation at sign-out, password change, role change and suspension.
- Idle and absolute limits. Ask again for the password before changing email, password, payout or MFA.
- Cookie: `__Host-` prefix, `HttpOnly`, `Secure`, `SameSite=Lax` or `Strict`, no `Domain`.

## Reset and invitations

Single use, random, stored hashed, short life, same reply whether or not the account exists. Build the link from configuration, **never from the `Host` header**. Using it ends other sessions.

## JWT, if you need it

Check signature, algorithm, issuer, audience and expiry. Short life, rotating refresh tokens with reuse detection. OAuth: exact redirect addresses, PKCE, no implicit or password grant ([RFC 9700](https://datatracker.ietf.org/doc/html/rfc9700)). The payload is readable by anyone holding it.
