# Npdatetime for .NET

Nepali (Bikram Sambat) dates: BS and AD conversion, formatting, fiscal years, panchang and festivals. .NET 8 or later.

```csharp
var date = new NepaliDate(2083, 9, 16);
date.ToDate();                                      // 2026-12-31
NepaliDate.FromDate(new DateOnly(2026, 12, 31));    // 2083-09-16
```

In the repository, run `bindings/c/build.sh` once (it needs Rust), then `dotnet add reference` to `src/Npdatetime.csproj`.
`dotnet run` in `test` checks it.

> **Future BS dates can change.** Nepal finalizes the calendar of each year only shortly before the year begins. Update
> npdatetime every year, or load your own calendar data with `NepaliDate.SetCalendar(json)`. For contracts, store the AD date too.
> [More about future years](https://4mritgiri.github.io/npdatetime/accuracy/#future-years)

[Documentation](https://4mritgiri.github.io/npdatetime/languages/#c)
