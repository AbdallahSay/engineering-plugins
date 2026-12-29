# How the pipeline enters a server

The question behind it: if someone controls the pipeline for one minute, what can they do? The answer should be "release one package", not "own the machine".

## Three ways
| Way | Good | Price |
|---|---|---|
| Server pulls: a timer looks for an approved version | no entry from outside, no key in CI | delay; result must be reported back |
| Pipeline pushes through SSH with one allowed command | simple, immediate | a stored key; port 22 open to changing addresses |
| Runner on the server | no open port | the pipeline's code runs there: only for private repositories, and then as a small account |

For one server, push with a limited key is a good start. Move to pull when the key troubles you, or when there are several servers.

## A key that can do one thing
In `authorized_keys` of the account `deploy`:
```
restrict,command="/usr/local/bin/release-gate" ssh-ed25519 AAAA... ci-production
```
`restrict` switches off forwarding and terminal; `command` runs whatever the client asks for ([format](https://man.openbsd.org/sshd#AUTHORIZED_KEYS_FILE_FORMAT)). The request is in `SSH_ORIGINAL_COMMAND`: text from outside, so check it strictly.
```bash
#!/usr/bin/env bash
set -euo pipefail
read -r verb version sum extra <<< "${SSH_ORIGINAL_COMMAND:-}"
[[ "$verb" == release && -z "${extra:-}" ]] || { echo "refused" >&2; exit 1; }
[[ "$version" =~ ^[0-9a-f]{40}$ && "$sum" =~ ^[0-9a-f]{64}$ ]] || { echo "refused" >&2; exit 1; }
exec 9> /run/lock/shop-release.lock
flock -n 9 || { echo "another release is running" >&2; exit 1; }
incoming=$(mktemp -p /srv/shop/incoming)
trap 'rm -f -- "$incoming"' EXIT
head -c 500000000 > "$incoming"
echo "$sum  $incoming" | sha256sum --check --quiet
sudo -n /usr/local/sbin/shop-release "$version" "$incoming"
```
- The script and its folder belong to root; `deploy` cannot change them.
- `sudo` allows exactly this one program. A rule such as `systemctl *` is almost root.
- `shop-release` carries out the steps in [one server](../../deploy/references/one-server.md), migration excluded or as an own step with its own account.
- The lock covers deployments by hand as well (OP-09).
- The checksum comes through the same channel as the package, so it finds damage, not a dishonest pipeline.

This is a pattern to adapt. It was read and syntax-checked, not run against a server.

## Knowing the server
Store the server's public host key once, compared through the provider's console, as a variable in the environment. `ssh-keyscan` inside the job trusts whoever answers at that moment; `StrictHostKeyChecking=no` trusts everyone (OP-52).

## Keys
- One key for each environment, stored in the *environment*, so that a workflow on another branch cannot read it.
- An owner, a creation date, and a way to replace it: add the new one, use it, remove the old one.
- In the cloud, OpenID Connect gives credentials for minutes, tied to repository and environment.
- Pulling images: a read-only token.

## Port 22
Addresses of GitHub's runners change and are shared with everyone else, so allowing them adds little. With keys only and a limited account, an open SSH port is acceptable for many small systems; whether for yours is a question for `app-security`. A private network such as WireGuard, or the pull way, closes it.

## What the pipeline must not have
Your personal key, root, the database's administrator password, the right to delete backups, the right to change DNS. If a migration needs table rights, it runs on the server with an account that lives there.

## After a suspected leak
1. Block first: remove the key on the server and the secret in the repository.
2. List what it could do and since when; read the server's log for that account (`journalctl -t sshd`, plus the release log).
3. Replace every secret that the job could read, not only the leaked one.
4. Then find out how. `app-security` leads this, `operations:incident` keeps the time line.
