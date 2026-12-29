# Settings and secrets per environment

One package, several environments: only settings differ. Secrets policy (who, how strong, how often replaced) belongs to `app-security`; this page puts it on a machine.

## A list with names, never values
Keep in the repository a table: name, meaning, required or not, secret or not, who can give it, example value that cannot work in production. With it you can compare environments without seeing a secret, and rebuild after a loss.

Compare names only:
```bash
diff <(cut -d= -f1 staging.env | sort) <(cut -d= -f1 production.env | sort)
```
Run that where the files live; do not copy them to your computer.

## Fail at the start
A missing required setting must stop the program with the setting's *name*. A friendly default (`localhost`, an empty key, development mode) is found weeks later. In .NET: options with validation and `ValidateOnStart()`. In Node: check all names in one place before listening.

At start, log the version, environment name, time zone and which optional functions are off. Never values.

## .NET particulars
- `ConnectionStrings:Main` becomes `ConnectionStrings__Main`.
- Later sources win: `appsettings.json`, `appsettings.{Environment}.json`, environment, command line. Without an environment name it is Production.
- Linux file names are case-sensitive: `appsettings.production.json` is silently ignored when the environment is `Production`.
- Data Protection keys: set a persistent folder and `SetApplicationName`, or a move or new container signs everyone out. With your own folder the keys are stored unencrypted unless you add protection ([defaults](https://learn.microsoft.com/en-us/aspnet/core/security/data-protection/configuration/default-settings)). Back them up together with the data they protect.

## Where a secret may live, best first
1. Nowhere: the platform's identity instead of a password.
2. The platform's secret store, or a systemd credential (`LoadCredential=`, `LoadCredentialEncrypted=`).
3. A file owned by root with mode 0600, given to the service through systemd, or as a Compose `secrets:` file.
4. `EnvironmentFile=` with mode 0600. Known weakness: the environment is inherited by child processes and appears in crash reports.

Not: the unit file, an image, the repository, a chat, the pipeline's output.

## Looking without showing
```bash
test -s /etc/shop/db-password && echo "present, $(wc -c < /etc/shop/db-password) bytes"
systemctl show shop -p EnvironmentFiles
docker compose config --quiet
```
Avoid `printenv`, `cat .env`, `docker inspect`, `systemctl show NAME` without `-p`, and `docker compose config` without `--quiet`: they print values (OP-56). If a value was shown, tell the user, and have it replaced.

## Replacing a secret without an outage
Two values must be valid for a while: create the new one, give it to the program, restart, check, then remove the old one. If the provider allows only one, plan the gap. Write down where each secret is used; the forgotten place is usually the backup job.

## Environments
| | Local | Test (staging) | Production |
|---|---|---|---|
| Data | invented | invented or made anonymous | real |
| Secrets | own | own | own |
| Mail, SMS, payments | caught locally | provider's test mode | real |
| Search engines | - | closed, with sign-in | open |
| Same package | no | yes | yes |

A test environment differs from production in size, data and traffic. Write the differences down, so that "worked in staging" is read correctly. If there is no staging, say so in the release plan: the first real test is production, therefore smaller steps, a quiet hour and a watched return.

## Switches for features
A switch separates "released" from "visible". Keep them few, with an owner and an end date; state the default when the switch cannot be read. Turning one off is a change to production as well, so it needs the yes, but it is often the fastest way back. Test the off position: Cloudflare's December 2025 outage came from a [switch path nobody had tried](https://blog.cloudflare.com/5-december-2025-outage/).
