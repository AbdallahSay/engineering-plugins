# Containers on one server

## When they pay off
Yes, if at least one is true: the test environment must be identical to production; several programs need different runtimes; you move between machines; the team already works with them. No, if one published .NET or Node program runs well under systemd and nobody in the team can explain container networks at three in the morning. Containers add images to patch, networks and volumes to back up. They do not add availability on one machine.

Keep the database outside Compose, or give it a named volume, its own backup and a fixed version (OP-37). An upgrade to a new major version of PostgreSQL needs a data migration, not a new tag.

## Image
```dockerfile
FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
WORKDIR /src
COPY . .
RUN dotnet publish src/Shop.Api -c Release -o /out

FROM mcr.microsoft.com/dotnet/aspnet:10.0
WORKDIR /app
COPY --from=build /out .
USER $APP_UID
ENTRYPOINT ["dotnet", "Shop.Api.dll"]
```
- The official .NET images define the non-root account `app`, but do not switch to it: `USER` is yours to write. They listen on 8080 since .NET 8 ([port change](https://learn.microsoft.com/en-us/dotnet/core/compatibility/containers/8.0/aspnet-port)).
- Small ("chiseled") images have no shell and no curl; without the `-extra` form also no ICU or time zone data. Arabic sorting and local times then fail or change (OP-32).
- `.dockerignore`: `.git`, `bin`, `obj`, `node_modules`, `.env`.
- Never a secret in `ARG` or `ENV`; use a build secret (`RUN --mount=type=secret`).

## Compose
```yaml
services:
  app:
    image: registry.example.com/shop:${VERSION:?set VERSION}
    restart: unless-stopped
    stop_grace_period: 40s
    ports:
      - "127.0.0.1:8080:8080"
    healthcheck:
      test: ["CMD", "dotnet", "Shop.Api.dll", "--health"]
      interval: 15s
      timeout: 3s
      retries: 3
      start_period: 30s
    logging:
      driver: local
    volumes:
      - uploads:/var/lib/shop/uploads
      - keys:/var/lib/shop/keys
volumes:
  uploads:
  keys:
```
`--health` stands for a small mode in your own program that asks its own readiness address; the image has no curl. Remove the line if you do not build that.

Facts that surprise:
- Outside Swarm an unhealthy container is only *marked*; Docker does not restart it. Something must read the mark: your release script, `depends_on`, or a monitor.
- Docker gives 10 seconds before the kill; .NET takes up to 30. Hence `stop_grace_period`.
- `docker compose up -d` recreates the container: a gap, like a restart.
- Published ports go around ufw (OP-20).
- `json-file`, the default log driver, has no size limit; `local` rotates ([logging](https://docs.docker.com/engine/logging/configure/)). A change in `daemon.json` applies only to containers created afterwards.

## Release
```bash
set -euo pipefail
docker compose config --quiet
docker compose pull app
docker compose up -d --no-deps --wait --wait-timeout 60 app
```
`--wait` uses the health check, so it is only as honest as that check. After it: Nginx may still hold the old address if it uses the container's name (OP-23); with a port on 127.0.0.1 it does not.

**Way back:** the previous `VERSION`, same three commands. Write the running version to a file on the server and keep the last images: cleaning with `-a` removes exactly the image you would return to. `docker image prune -a --filter "until=240h"` removes unused images created more than ten days ago; show `docker image ls` first.

## A registry can fail too
Pull before the switch, not during it. Docker Hub limits anonymous pulls per address ([limits](https://docs.docker.com/docker-hub/usage/)), and a shared provider address may already be at the limit. Keep the current and previous image on the server.

## Updates
The base image is part of your program. Rebuild on a schedule, even without code changes, so that security fixes arrive; then release like any other version. Tools that replace running images by themselves take away the plan, the check and the way back.
