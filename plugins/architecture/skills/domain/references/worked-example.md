# Worked example: a booking

Compiled and run while writing this file (.NET 10, C# 14).

## What an assistant typically writes

```csharp
public class Booking
{
    public Guid Id { get; set; }
    public string Status { get; set; } = "Pending";
    public DateTime Start { get; set; }
    public DateTime End { get; set; }
    public string? CancelReason { get; set; }
}

public class BookingService(IBookingRepository repository)
{
    public async Task CancelAsync(Guid id, string reason)
    {
        var booking = await repository.GetByIdAsync(id);
        if (booking == null) throw new Exception("Booking not found");
        if (booking.Start < DateTime.Now) throw new Exception("Cannot cancel");
        booking.Status = "Cancelled";
        booking.CancelReason = reason;
        await repository.UpdateAsync(booking);
    }
}
```

It looks tidy and passes a happy-path test. The problems:

- Any other code can set `Status` and skip the rule. An import and an admin screen soon will.
- A cancelled booking can be cancelled again, and the first reason is lost.
- `DateTime.Now` is the server's local time, and no test can control it.
- Callers can't tell "not found" from "too late" without reading message text.
- Two requests at once: the last one wins silently.
- An interface with one implementation hides the only useful fact: how it is loaded.

## The same rule with a home

```csharp
public enum BookingStatus { Pending = 1, Confirmed = 2, Cancelled = 3 }

public enum CancelResult { Cancelled, AlreadyCancelled, TooLate }

public sealed class Booking
{
    private Booking() { }   // for EF Core

    public Booking(Guid id, Guid roomId, DateTimeOffset start, DateTimeOffset end)
    {
        if (end <= start) throw new ArgumentException("End must be after start.", nameof(end));
        (Id, RoomId, Start, End, Status) = (id, roomId, start, end, BookingStatus.Pending);
    }

    public Guid Id { get; private set; }
    public Guid RoomId { get; private set; }
    public DateTimeOffset Start { get; private set; }
    public DateTimeOffset End { get; private set; }
    public BookingStatus Status { get; private set; }
    public string? CancelReason { get; private set; }

    public CancelResult Cancel(string reason, DateTimeOffset now)
    {
        if (Status == BookingStatus.Cancelled) return CancelResult.AlreadyCancelled;
        if (now >= Start) return CancelResult.TooLate;
        (Status, CancelReason) = (BookingStatus.Cancelled, reason);
        return CancelResult.Cancelled;
    }
}
```

```csharp
internal static class CancelBooking
{
    internal sealed record Request(string Reason);

    internal static async Task<IResult> Handle(
        Guid id, Request request, BookingDb db, TimeProvider clock, CancellationToken ct)
    {
        var booking = await db.Bookings.SingleOrDefaultAsync(b => b.Id == id, ct);
        if (booking is null) return Results.NotFound();

        var result = booking.Cancel(request.Reason, clock.GetUtcNow());
        if (result == CancelResult.TooLate)
            return Results.Problem(statusCode: 409, title: "The booking has already started.");

        await db.SaveChangesAsync(ct);          // a version column turns a race into DbUpdateConcurrencyException
        return Results.NoContent();             // cancelling twice is harmless
    }
}
```

What changed, and why it is not ceremony: one class fewer, no interface, and the rule can't be skipped by code outside the class. What still belongs elsewhere: the tenant scope in the query (`app-security`), the version column and "no overlapping bookings" in the database (`database`), input limits at the edge (`backend`).

## Tests that would catch a regression

```csharp
public class BookingTests
{
    private static readonly DateTimeOffset Start = new(2030, 1, 10, 9, 0, 0, TimeSpan.Zero);
    private static Booking New() => new(Guid.NewGuid(), Guid.NewGuid(), Start, Start.AddHours(1));

    [Fact]
    public void Cancelling_twice_keeps_the_first_reason()
    {
        var booking = New();
        booking.Cancel("first", Start.AddDays(-1));

        Assert.Equal(CancelResult.AlreadyCancelled, booking.Cancel("second", Start.AddDays(-1)));
        Assert.Equal("first", booking.CancelReason);
    }

    [Fact]
    public void Exactly_at_the_start_it_is_too_late() =>
        Assert.Equal(CancelResult.TooLate, New().Cancel("late", Start));
}
```

The second test fixes the edge that a requirement usually leaves open. If the owner didn't say it, ask, or list it as an assumption.

## When this would be too much

If `Cancel` only sets a flag, nothing depends on time, and no second place writes the status, then `ExecuteUpdateAsync` in the handler is the better answer. The model earned its place through three rules on one status, not because "entities should be rich".
