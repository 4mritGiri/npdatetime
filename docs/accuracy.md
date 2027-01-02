---
title: How accurate the Nepali calendar is
description: Where npdatetime's BS month lengths come from, which years are certain, and how to use your own calendar data.
---

# Accuracy and your own calendar

## What is supported

Every date from **1 Baisakh 1975 to 30 Chaitra 2100 BS**, which is 13 April 1918 to 2044 AD. Outside that range you get an error, never a guess.

BS months have 29 to 32 days and no fixed rule gives the lengths, so the library has a table of every month.

## How it is checked

- Every day in the range is converted from BS to AD and back in the tests.
- The picker and the Rust library calculate separately. The [home page](index.md) and the
  [playground](/npdatetime/playground/#convert) let you compare them for all 46,022 days.
- Ashadh 2082 has 32 days, so fiscal year 2082/83 began on 17 July 2025. Versions before 0.2.13 had this wrong.

These checks show that the arithmetic is right. They cannot show that the table agrees with a calendar that is not
published yet.

## Future years

No library can know the BS calendar years ahead. Nepal finalizes the calendar of each year only shortly before the year
begins. Until then the month lengths here are the expected ones, and a month can still become a day longer or shorter.
Every BS date after such a month then falls on another AD date, until a later month makes up for it. This is how the Nepali
calendar works, and it is the same in every library and app.

What to do:

- **Every year**, when the new calendar is out, compare it with the table, in the [converter](converter.md) for example.
- **If it differs**, update npdatetime, or do not wait for a new version and [use your own calendar](#use-your-own-calendar).
- **For loans, deposits and contracts**, store the AD date next to the BS date. The AD date of a day never changes.

| For | Update with |
|---|---|
| Web | `npm install @4mritgiri/npdatetime@latest`, or the new version in the address of the CDN |
| Django | `pip install -U django-npdt npdatetime` |
| Python | `pip install -U npdatetime` |
| Rust | `cargo update -p npdatetime`, after raising the version in `Cargo.toml` if needed |
| Java, C#, Go, Dart, C, PHP | Take the [latest release](https://github.com/4mritGiri/npdatetime/releases/latest), or pull the repository and build again |

### Which years are final

This version knows that the calendar is published up to **BS 2083**. The calendar of 2084 is expected in the second week of
Magh 2083 ([Nepal Khabar](https://nepalkhabar.com/society/294490-2026-12-22-8-30-41),
[Radio Nepal](https://radionepalonline.com/2026/12/22/758265.html)).

In a date field, turn on `warnUnconfirmed` (`warn_unconfirmed` in Django). Under a date in a later year it then says that the date
can still move by a day. The date is accepted as usual. In code:

| Language | Is the year of this date final? | The last final year |
|---|---|---|
| Python | `date.is_confirmed` | `npdatetime.confirmed_year()` |
| JavaScript | `date.isConfirmed` | `confirmedYear()`, or `NepaliDatePicker.confirmedYear` |
| Rust | `date.is_confirmed()` | `calendar().confirmed()` |
| Java, Kotlin | `date.isConfirmed()` | `NepaliDate.confirmedYear()` |
| C# | `date.IsConfirmed` | `NepaliDate.ConfirmedYear` |
| Go | `date.IsConfirmed()` | `npdatetime.ConfirmedYear()` |
| Dart | `date.isConfirmed` | `NepaliDate.confirmedYear` |
| C | | `npdt_confirmed_year()` |
| PHP | `$date->is_confirmed()` | |

Once a year the next calendar is compared with the table and this year is raised. You can help, also without programming:
[the yearly calendar update](https://github.com/4mritGiri/npdatetime/blob/master/CONTRIBUTING.md#-the-yearly-calendar-update).

When the next calendar is published and agrees with the table, you need not wait for a new version. Give
`{"confirmed": 2084}` as [your own calendar](#use-your-own-calendar), alone or beside corrected years.

## Use your own calendar

If your bank or office keeps the calendar, or a published year differs, give the right month lengths as JSON:

```json
{"2083": [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30]}
```

Years you leave out stay as they are.

=== "Django"

    ```python
    # settings.py: one of these
    NPDT_CALENDAR = BASE_DIR / "calendar.json"
    NPDT_CALENDAR = "https://bank.example/api/bs-calendar"
    NPDT_CALENDAR = "myapp.calendar.get_calendar"  # a function that returns the data
    ```

    The server and the browser both use it.

=== "JavaScript"

    ```javascript
    await NepaliDatePicker.useCalendar("/api/bs-calendar.json");
    ```

    Every picker on the page uses it. Your server must use the same data.

=== "Python"

    ```python
    npdatetime.set_calendar({2083: [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30]})
    ```

=== "Rust"

    ```rust
    set_calendar(Calendar::from_json(text)?);
    ```

=== "Java, Kotlin"

    ```java
    NepaliDate.setCalendar(json);
    ```

=== "C#"

    ```csharp
    NepaliDate.SetCalendar(json);
    ```

=== "Go"

    ```go
    err := npdatetime.SetCalendar(json)
    ```

=== "Dart"

    ```dart
    NepaliDate.setCalendar(json);
    ```

=== "C"

    ```c
    char *reason = npdt_set_calendar(json); /* NULL when it is used */
    ```

The calendar counts for the whole program, so set it when the program starts. The PHP extension cannot load one yet: update
it instead.

The data is refused as a whole when a month does not have 29 to 32 days, or when a year became longer or shorter and the
years after it do not make up for it. Otherwise every later date would silently move by a day.

[Report a wrong date](https://github.com/4mritGiri/npdatetime/issues){ .md-button }
