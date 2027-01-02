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

!!! warning "Future years"
    The month lengths of a coming year are final only when Nepal's calendar for it is published. If a contract depends on a
    BS date years ahead, store the AD date too, and compare the table with the published calendar every year.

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

The data is refused as a whole when a month does not have 29 to 32 days, or when a year became longer or shorter and the
years after it do not make up for it. Otherwise every later date would silently move by a day.

[Report a wrong date](https://github.com/4mritGiri/npdatetime/issues){ .md-button }
