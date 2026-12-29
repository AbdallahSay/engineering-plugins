# Hosting ASP.NET Core in tests

Statements marked ✔ were run on .NET 10 while writing this page. Repeat them if your version differs.

## A base that behaves like production

```csharp
public sealed class ApiFactory(string connectionString, TimeProvider clock) : WebApplicationFactory<Program>
{
    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        builder.UseEnvironment("Testing");
        builder.UseSetting("ConnectionStrings:Default", connectionString);
        builder.ConfigureTestServices(services =>
        {
            services.Replace(ServiceDescriptor.Singleton(clock));
            services.AddHttpClient<RatesClient>().ConfigurePrimaryHttpMessageHandler(() => new StubHandler(_ => throw new InvalidOperationException("unexpected outside call")));
        });
    }

    public HttpClient Browser() => CreateClient(new() { BaseAddress = new Uri("https://localhost"), AllowAutoRedirect = false });
}
```

Since .NET 10 a source generator makes `Program` public; the hand-written `public partial class Program` is [no longer needed](https://learn.microsoft.com/en-us/aspnet/core/release-notes/aspnetcore-10.0). Older versions need it.

## Traps

| Trap | What happens | Do |
| --- | --- | --- |
| `ConfigureAppConfiguration` in the factory | ✔ Code in `Program` that reads `builder.Configuration["X"]` before `Build()` doesn't see the value; code that reads it later does. Half the app uses the test value | `builder.UseSetting("X", …)`: ✔ visible in both places |
| No environment set | ✔ Runs as `Development`: detailed errors, user secrets, `appsettings.Development.json`, relaxed checks | `UseEnvironment("Testing")`, and one test that starts with `Production` and valid settings |
| Default client | ✔ An anonymous request for a page ends as **200** on the login page, because redirects are followed | `AllowAutoRedirect = false`, then check 302 and its `Location` |
| `http://localhost` base address | ✔ A `Secure` cookie isn't sent back, so a signed-in client is anonymous | `https://localhost` |
| Cookie authentication and APIs | From .NET 10, known API endpoints answer 401/403 instead of redirecting; pages still redirect. Older tests expecting 302 change | Check both kinds of endpoint |
| Replacing `AddDbContext` by removing `DbContextOptions<T>` only | ✔ EF Core 9 and later also keep the first configuration: "only a single database provider" error | Prefer changing the connection string. Otherwise also `RemoveAll<IDbContextOptionsConfiguration<T>>()` |
| Fake authentication handler | The real cookie, token, lockout and CSRF rules never run | Sign in through the real endpoint. If a fake is unavoidable, keep a few tests with the real one |
| Hosted services | They start with the host and touch data during tests | Remove the ones that the test isn't about; test each through its own method and with a fake clock |
| One factory per test | Every start costs again | One per class or collection; use `WithWebHostBuilder` only where settings differ |

## What the in-memory server can't show

`TestServer` has no network ([documented limits](https://learn.microsoft.com/en-us/aspnet/core/test/middleware)):

- ✔ `RemoteIpAddress` is `null`. Rate limits "per address" put everyone in one bucket.
- ✔ A 1,000-byte body passed a 10-byte `RequestSizeLimit` with 200. The real server answered 413.
- No TLS, no HTTP/2 or 3 behaviour, no `Content-Length` by default, no proxy.

For these start Kestrel through the same factory (.NET 10):

```csharp
await using var factory = new ApiFactory(connectionString, TimeProvider.System);
factory.UseKestrel(0);          // before the first client; 0 = any free port
factory.StartServer();
using var client = factory.CreateClient();   // now talks over a real socket
```

A browser can use that address as well. Rules enforced by a reverse proxy need a test against that proxy.

## Tests of starting and refusing to start

"The app refuses a bad setting" is the easiest test to get wrong: every broken fixture also makes the app fail to start, and most of those failures are `InvalidOperationException` ✔.

```csharp
[Fact]
public void Refuses_to_start_when_the_key_folder_is_missing()
{
    using (var good = Factory(keys: existingFolder)) good.CreateClient();     // starts when valid

    using var bad = Factory(keys: "/does/not/exist");
    var error = Assert.Throws<InvalidOperationException>(() => bad.CreateClient());
    Assert.Contains("DataProtection:KeysPath", error.Message);                 // and refuses for this reason
}
```

Change exactly one thing between the two. The same pattern applies to every "is refused" test.

## Reading results

- Check bodies as raw JSON for public endpoints. Deserialising into your own DTO silently drops the extra field that leaks.
- After a write, read through a new `DbContext` or raw SQL. The one that wrote answers from its own memory.
- A 500 is never an acceptable alternative: assert the exact status, not "not 200".
- Error answers: check the content type `application/problem+json` and that no exception text is present in `Production`.
