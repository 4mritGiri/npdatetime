# npdatetime for Dart

Nepali (Bikram Sambat) dates: BS and AD conversion, formatting, fiscal years, panchang and festivals.

```dart
final date = NepaliDate(2083, 9, 16);
date.toDateTime();                                   // 2026-12-31
NepaliDate.fromDateTime(DateTime(2026, 12, 31));     // 2083-09-16
```

Run `bindings/c/build.sh` in the repository once (it needs Rust). When the library is not where the system looks for
libraries, set `npdatetimeLibrary` to its path before the first date. A phone app needs the library built for that phone.

> **Future BS dates can change.** Nepal finalizes the calendar of each year only shortly before the year begins. Update
> npdatetime every year, or load your own calendar data with `NepaliDate.setCalendar(json)`. For contracts, store the AD date too.
> [More about future years](https://4mritgiri.github.io/npdatetime/accuracy/#future-years)

[Documentation](https://4mritgiri.github.io/npdatetime/languages/#dart)
