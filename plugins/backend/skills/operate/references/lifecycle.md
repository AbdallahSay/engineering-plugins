# Start, health, stop, deploy

## Health checks

```csharp
builder.Services.AddHealthChecks()
    .AddCheck<DatabaseReady>("database", tags: ["ready"], timeout: TimeSpan.FromSeconds(3));

app.MapHealthChecks("/health/live", new() { Predicate = _ => false });                // the process answers
app.MapHealthChecks("/health/ready", new() { Predicate = c => c.Tags.Contains("ready") });
```

| Probe | Checks | On failure |
|---|---|---|
| live | nothing but the process itself | restart |
| ready | what *this instance* needs for most requests | no traffic, no restart |
| start | finished loading | wait |

- Database down and live fails: the platform restarts all instances, again and again, and adds load to a database that is trying to recover.
- Do not put an external provider into ready: its outage would take your whole site down for one feature. Report it as a metric.
- **Database in ready: yes or no?** Sources disagree. Microsoft's examples include it. Amazon keeps shared dependencies out of the checks that act fast, because all instances fail together, and lets monitoring report them ([article](https://aws.amazon.com/builders-library/implementing-health-checks/)). What decides: does your balancer keep sending traffic when all instances are unready ("fail open"), and can you serve anything useful without the database? If you have cached or static pages, leave it out.
- A broken instance can be very fast: it answers errors quickly and attracts traffic. Compare error rates per instance.
- The check has its own short timeout and is cheap. A probe every 5 s × instances is constant load.
- Details (versions, server names, exceptions) not to the public: status only, or an internal port. Exclude health paths from logs, rate limits, HTTPS redirect and authentication as needed.
- ASP.NET Core answers 503 when unhealthy by default, and 200 when "degraded".

[Health checks](https://learn.microsoft.com/en-us/aspnet/core/host-and-deploy/health-checks).

## Start

- Fail early: configuration, required files, a check that every service can be created (`ValidateOnBuild`).
- Do **not** require the database for starting; let ready report it. Otherwise a restart during a database outage keeps the application down after the database is back.
- Migrations are a step of the deployment, not of `Program.cs`: with two instances they race, the application needs rights to change the schema, and a failure looks like a crash loop. See `database`.
- Warm up what the first user would pay for, before ready turns true.

## Stop

1. The platform takes the instance out of rotation and sends TERM, at about the same time. Some requests still arrive: keep serving for a few seconds. ASP.NET Core does not wait by itself; in Kubernetes use a `preStop` pause of about 5 s, elsewhere mark unready first.
2. The host stops accepting, waits for running requests, and stops hosted services in reverse order.
3. After `ShutdownTimeout` (30 s by default for everything together) it gives up.
4. The platform kills after its own grace period: 30 s in Kubernetes, 10 s for `docker stop`, 90 s in systemd by default. It must be longer than pause plus `ShutdownTimeout`.

```csharp
builder.Services.Configure<HostOptions>(o =>
{
    o.ShutdownTimeout = TimeSpan.FromSeconds(20);
    o.ServicesStopConcurrently = true;
});
```

WebSockets, server-sent events and long polls keep the server waiting: listen to `ApplicationStopping` and end them; clients reconnect.

The process must receive the signal: `ENTRYPOINT ["dotnet", "Api.dll"]` in list form. Behind a shell script use `exec`.

## Two versions at once

Every deployment without a pause runs old and new side by side; a rollback too. So for one release:

- the new code works with the old schema, or the schema change is only an addition;
- the old code tolerates new enum values, messages and cache entries (format version in the key);
- keys that sign cookies and tokens (ASP.NET Core Data Protection) are stored outside the release folder and shared by the instances, or every user is signed out;
- sticky state in memory (uploads in parts, sessions) does not exist.

## Restart policy

systemd: `Restart=always`, `RestartSec=2`, and a limit so that a crash loop becomes visible. On .NET 10 `on-failure` is not enough, because a crashed worker ends the process with code 0.

## After the deployment

Within ten minutes: version endpoint shows the new one on every instance; one read and one write by hand or script; error share and p95 compared with an hour ago; oldest waiting job; new kinds of log errors. Decide *before* deploying which number triggers the way back.

Background: [host shutdown](https://learn.microsoft.com/en-us/dotnet/core/extensions/generic-host), [pod lifecycle](https://kubernetes.io/docs/concepts/workloads/pods/pod-lifecycle/).
