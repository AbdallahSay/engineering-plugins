# Screens that keep people safe

Many real losses need no broken code, only a screen that lets a person make the wrong move.

## Clickjacking and deceptive content

- `frame-ancestors 'none'`, so no one can lay an invisible copy of the app under their own button.
- User text can imitate the interface: a shop named "Security notice: call 0100…", a link whose text shows another address, right-to-left override characters that disguise a file name. Limit length, strip control characters, keep a mixed-direction value in its own `<bdi>` element, and show the real domain next to outside links.
- Mark content that comes from users or outside as such. Never put it inside a system message.

## Sign-in and recovery screens

- One message for a wrong password and an unknown account. Same for reset.
- Allow paste and password managers; use the correct `autocomplete` (`username`, `current-password`, `new-password`, `one-time-code`).
- Show recent sign-ins and a "sign out everywhere" button.
- Never ask for a password or code in a place the user can't recognise.

## Dangerous actions

- Name the object and the effect: "Delete the Lunch menu and its 24 items", not "Are you sure?".
- Prefer undo or a waiting period over confirmation. For irreversible ones, ask for the name or for the password again.
- Admins see **which tenant** they are in at all times. Acting as a customer shows a permanent banner.
- Block double submission on the server; disabling the button only helps.
- Say "saved" only after the server confirmed it. Show 403, 409 and an expired session as different things.

## Showing sensitive data

Mask by default, reveal on request, and record the reveal. Clear it when leaving the page. Don't put a secret in a tooltip, title or copied text without saying so. Show a new API key once.

## Permissions and consent

Ask for camera, location or notifications at the moment they are needed, with the reason. The refusal button is as easy to find as acceptance. No pre-ticked consent.
