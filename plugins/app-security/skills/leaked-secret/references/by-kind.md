# What each kind of secret needs

Provider screens change. Open the provider's current page before giving exact steps.

| Kind | Replace and revoke | Also check |
| --- | --- | --- |
| Cloud access key | Create, switch, disable, watch, then delete | New users, keys, roles, machines in every region, spending |
| Source-control token | Revoke; check applications and deploy keys | Pushes, new workflows, changed secrets, new collaborators, private repositories that were cloned |
| Package registry token | Revoke; require strong sign-in for publishing | Versions you did not publish: tell users, deprecate them |
| Payment provider key | Roll with the provider's overlap option if it has one | Refunds, payouts, changed bank details, webhook addresses |
| Webhook secret | Accept old and new for a short time, then the new only | Forged events processed since the exposure |
| Database password | New login beside the old one, switch, drop the old | Connections from unknown addresses, new logins, exports; is the port public? |
| Token-signing key | New key with a new identifier; everyone signs in again | Tokens for administrators made during the period |
| ASP.NET Core Data Protection keys | Revoke the key ring's keys, create new ones | Sessions, reset links and anything else protected with them stop working |
| Mail or SMS account | Replace; check sending rules and forwarding | Messages sent in your name, reset links that were read |
| AI provider key | Replace; set a spending limit | Usage per day, stored files or conversations |
| Private key of a certificate | New key pair and certificate, revoke the old | Copies on other servers |
| SSH key | Remove from every `authorized_keys`, add the new | Logins, added keys, scheduled jobs |
| A person's password | Change, end all sessions, add a second factor | The same password elsewhere |
| Session cookie | End the session on the server | Changes made during it; a second factor does not help here |

## Order when the service cannot stop

1. Can the service accept two secrets at once? Then: add the new, deploy, confirm that all instances use it, revoke the old.
2. Only one at a time? Prepare the deployment first, then replace and deploy together. Tell people about the short interruption.
3. If misuse is visible, do not wait for either. Revoke, and accept the interruption.

## Where the value may also be

Build logs and artefacts · container layers · source maps and bundles · error tracker · chat, tickets, e-mail · screenshots · shell history · backups · a colleague's clone · agent-tool configuration files · this conversation.

A log that masks a secret does not mask its encoded or shortened form. Delete a build log that contains it, after rotating.

## If it was public

Assume that it was found within minutes. Automated searches read public repositories continuously. Some providers disable keys that they find; do not count on it, and do not take silence as proof.

*Judgement*, except where the main skill links a source.
