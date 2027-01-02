# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## Unreleased

### Added
- Point at the tab of the website to see today's full BS date, the weekday and the tithi of this minute.
- A link to a day of the patro, such as `/patro/2083-09-18`, shows that day on a calendar in WhatsApp, Facebook, Slack and others. The
  first page and the patro show today. There are pages for this and the next BS year.
  Beside the calendar are the moon and its phase, sunrise and sunset, and the tithi, nakshatra, yoga and karana at sunrise.
- The Java, .NET and C packages of a release also work on a Mac with an Intel processor.
- The patro can be copied as a picture, alone or with the chosen day, and saved as a wallpaper in the size of the screen.
- The patro shows the tithi, nakshatra, yoga, karana and bar of this minute beside the calendar, with when each ends and what
  comes next. It changes by itself. Other days show what is there at sunrise.
- `panchang()` has the choghadiya in every language: `day_choghadiya` (दिन फल) and `night_choghadiya` (रात्रि फल), eight parts each with
  name, start, end and whether it is a good one. `moon_phase` is the phase in words, such as Waning crescent, घट्दो अर्धचन्द्र.
- The patro shows both tables with the part of this minute marked, the phase of the moon, and the way of the sun from sunrise to sunset.
- The patro has the way of the moon from moonrise to moonset, the moon of this second (direction, height, distance, next new and full
  moon), and a model of the lunar month in which the moon can be moved.
- The moon of the patro looks like a photo: its colour and craters are from maps of NASA, lit as the sun lights it at that moment.
- A page with the sky over Kathmandu: the sun and the moon of this second, a map with stars, constellations and planets that can be
  turned and played through time, the height of both through the day, twilight, tables of each month, and the sun through the year.
- The curves of the sun and the moon in the patro show the whole day, over and under the horizon, with the colours of the sky, and move
  with the clock. Point at one to see another time. The sun and the Earth are photos of NASA too.
- `Sun`, `SunDay`, `planets` and `seasons` in Rust, and `sky()`, `sunDay()` and `seasons()` in the JavaScript package.
- `Moon::at` in Rust and `moon(Date.now())` in the JavaScript package: the moon as it is seen from Kathmandu at any moment.
- A date knows whether the calendar of its year is final: `is_confirmed` in Python, and the same in every language. The calendar is
  published up to BS 2083. When the next one is out, `{"confirmed": 2084}` in your calendar data says so before you update.
- `warnUnconfirmed` of the picker, `warn_unconfirmed` in Django: under a date in a later year the field says that the date can still
  move by a day. It is off unless you turn it on.

### Changed
- The website, every README and llms.txt say that **future BS dates can change**: Nepal finalizes each year only shortly before it
  begins. They also say how to update, and how to use your own calendar data in each language.
- The website follows the light or dark setting of the system, also when that changes. The button at the top still chooses one.
- The top bar of the website is glass while the page is scrolled: the page shines through it, blurred.
- The Lokta design of the website is a record on handmade paper, without printed borders, and red is only for days off and today.
- The heading of the calendar shows the year, then the month. For the month first, as before: `headerOrder: "month-year"`, in
  Django `header_order="month-year"`.

### Fixed
- On a phone the button for light and dark was partly outside the screen on the website.
- The distance of the moon in Rust (`moon_distance`) was up to some hundred kilometres off.
- The PHP extensions are in the files of a release, as it said. They need an older Linux than before (glibc 2.35).

## 0.3.0

### Added
- **Java and Kotlin** (`bindings/java`), **C#** (`bindings/csharp`), **Go** (`bindings/go`), **Dart** (`bindings/dart`) and
  **C** (`bindings/c`): conversion, formatting, fiscal years, panchang, festivals and your own calendar data. They are built
  from the repository and are not on Maven Central, NuGet or pub.dev yet.
- Code for the date picker in **Angular** and **Svelte**, and in forms of **Laravel**, **Spring**, **ASP.NET** and **Flask**, in the
  playground and the documentation. The React code also works in Next.js.
- TypeScript types for every option and method of the picker.

### Changed
- `today()` is the date in Nepal. It was the date in UTC, so from midnight to 05:45 in Nepal it was yesterday. This is for
  every language except the picker, which shows the date of the device.

### Fixed
- The PHP extension has the method names of its documentation: `to_gregorian()`, `from_gregorian()`, `get_year()`, `get_month()` and
  `get_day()`. Only `toGregorian()` and the like worked, which also stopped the Symfony bundle. Those names still work.
- PHP took a month or day of 257 for 1. It is refused now.
- A BS year before 1975 is refused. With the `astronomical` feature, as in Python, PHP and JavaScript, every such date was
  converted to a day in 2044 or later.

## 0.2.15

### Added
- A playground (`make playground`) replaces the enterprise design page. It uses the real
  picker, has every setting, and gives the code to copy for each supported language and framework.
- The year can come before the month in the heading of the calendar: `headerOrder: "year-month"`,
  in Django `header_order="year-month"`.
- `llms.txt`, a guide for AI assistants, in the npm package and the documentation site. The
  playground writes a prompt for them with the settings chosen there.
- A new website: a live picker and a wall calendar with the tithi on the first page, a BS and AD converter, the playground,
  and a guide for each language. `make serve-site` shows it locally.
- The website comes in four designs, each light and dark: Poster, Bahi-Khata, Night Desk and Lokta. Choose with the
  Design button. `Ctrl+K` opens the search, which also takes commands.
- A full patro on the website: the whole panchang of a day or a month, festivals, the year at a glance, and printing.
  It shows the official calendar for BS 1975 to 2100 or the astronomical one for any year. Everything on it comes
  from the library.
- **Panchang and festivals** in Rust, JavaScript, Python and PHP. `panchang()` of a date has the tithi, nakshatra, yoga, karana,
  sunrise, moonrise, lunar month, Rahu kaal and more. `festivals(year)` has the holidays and festivals of any BS year from 1 to
  9999, calculated from their tithi. In Rust: `Panchang` and `festivals` with the `astronomical` feature.
- `BsDate.monthStarts(year)` in JavaScript, `kathmandu_sunset` in Rust.
- `update_version.py` also updates the READMEs, the documentation and the changelogs.

### Changed
- The calendar icon of the picker shows today's day, in BS or AD like the field, and in its digits.
- **The tithi of a day is the one at sunrise in Kathmandu**, as in a printed calendar. It was the one at 17:45, which
  is a different tithi on about half of all days. This is for `tithi()`, `tithi_details()` and the picker's `showTithi`.
  In Rust: `TithiCalculator::of_day`.

### Fixed
- Positions of the sun and moon for the tithi. Tithis began and ended up to an hour or so too early or late; now within
  a few minutes of an ephemeris.
- With `showFiscalQuarter` off, the field no longer keeps an empty line under it.
- An AD date in 1918 or 2044, the first and last years, is read as AD. It was taken for a BS date.
- The astronomical calendar (`AstronomicalCalendar`, `BsDate`, `SankrantiFinder`): the sun drifted by up to a degree, half of
  the months began a day early or late in `BsDate`, and no leap month was ever found. Month starts now agree with the
  official calendar for 74% of months (44% before) and the others differ by a day. `NepaliDate` uses the official month
  lengths and was not affected.
- Sankranti times are within about 5 minutes of the Swiss Ephemeris from 1918 to 2044. They were up to 17 minutes off.
- `JulianDay` and `BsDate` use the Gregorian calendar before 1582 in both directions. They mixed it with the Julian one.
- A start or end time in `tithi_details()` in the last half second of a day had the wrong date.

## 0.2.14 - 2027-01-01

### Added
- **Your own calendar data.** Corrected BS month lengths, kept by a bank for example,
  can be given as JSON or as the address of a JSON document. The Rust library checks
  them and then uses them for every conversion (Rust, Python and JavaScript). Data that cannot be
  right is refused and the calendar stays as it was.
- An empty field shows an example date as its placeholder ("Start date" and "End date"
  in a range), unless it has a placeholder of its own: `showPlaceholder`.
- "Today" inside an empty field, beside the calendar icon. It is not shown when today
  cannot be chosen, in a range or for a date of birth: `showInputToday`.
- A date field in Django admin keeps its width when it is empty.

### Changed
- Dates read Poush 16, 2083 and Dec 31, 2026 by default.
- The example date under an empty field is shown only when the placeholder does not show one.
- Conversions look up the start of the year instead of adding up all years: about 50
  times faster from BS to AD, 90 times from AD to BS and 400 times for `add_days`.

## 0.2.13 - 2026-12-31

### Changed: new date picker
- The picker is rebuilt. People type or click; the original input keeps its name
  and always submits `YYYY-MM-DD` in the calendar given by `mode`.
- **New defaults.** A widget that does not say otherwise is in English, shows
  BS first, writes dates as 16 Poush 2083 / Dec 31 2026, and marks Saturday and
  Sunday as weekly off. The submitted calendar is unchanged: AD unless `mode="BS"`.
- `disable_weekends` blocks the days in `weekly_off`, Saturday and Sunday by
  default. It used to block Saturday in BS and Sunday in AD. For Saturday alone
  use `weekly_off=[6]`.
- `format` is how the field shows a date. It no longer changes the submitted value.
- `NepaliDateRangeField` checks that both dates exist and applies the widget's
  limits, and a half-filled range is an error instead of being dropped.
  `NepaliDateTimeField` applies the widget's limits too.
- CSS classes and custom properties of the old picker (`.npd-picker`,
  `--npd-primary`) are gone; see the README for the new ones.

### Added
- BS only, AD only or both calendars; date ranges with shortcuts; fiscal months,
  quarters and years; typed dates in any common English or Nepali form.
- Closed periods with their own message, no future dates, tenor buttons, next
  working day, date of birth mode, project-wide `NPDT_DEFAULTS` and `NPDT_THEME`.

### Fixed
- Asar 2082 has 32 days and Shrawan 2082 has 31; the calendar had them the other
  way round. BS dates from 16 July to 16 August 2025 move by one day, and fiscal
  year 2082/83 starts on 17 July 2025. BS dates of that month that were saved as
  text need checking.
- `django-npdt` requires the `npdatetime` of its own release, so the picker and the
  server use the same calendar.
- A typed day or month that does not exist is refused. It used to roll over, so
  32 became the 1st of the next month.
- Limits and holidays in one calendar were compared as text with dates in the other.
- Constitution Day (3 Asoj), Maghe Sankranti (1 Magh) and Labour Day (1 May) had
  wrong dates in `NepalPublicHolidays`.
- Festivals in `NepalPublicHolidays` follow the lunar month. They were tied to a
  BS month, so in many years they were missing, a month out, or listed twice.
  Compared with published calendars for 2075-2083; later years are a forecast.
- `{{ form.media }}` loads the script as a module; as a plain script it could not run.
- `NepaliDateRangeWidget` renders its inputs, and `{% nepali_date_picker %}` starts
  a picker and escapes its options.
- Arrow keys move in the calendar, which is one Tab stop instead of 42.
- Listeners are removed when a picker is destroyed or its input leaves the page.

## [0.2.5] - 2026-08-04

### Added
- **Enterprise Date Picker Options** (JS + Django):
  - `disabledDates` / `disabled_dates` — disable specific dates
  - `disabledDays` / `disabled_days` — disable specific weekdays (supports list, range `"1-5"`, mixed `"1-5,0"`)
  - `disablePastDates` / `disable_past_dates` — disable all dates before today
  - `disableWeekends` / `disable_weekends` — disable weekends (Sat in BS, Sun in AD)
  - `disableHolidays` / `disable_holidays` — disable holidays from holiday provider
  - `holidayNames` — holiday name tooltips for dates
  - `onDateDisabled` / `on_date_disabled` — behavior when disabled date is selected (`'prevent'` or `'warn'`)
  - `showTithi` / `show_tithi` — show lunar tithi on date hover
- **Django Admin Theme**:
  - `theme='admin'` option matching Django admin's color palette (#417690, #ba2121) and font stack
  - `admin_theme=True` shortcut
  - CSS isolation (`.npd-picker *` reset, `!important` overrides, `isolation: isolate`) to prevent host CSS conflicts
- **Holiday Provider System** (Django):
  - `HolidayProvider` base class for custom holiday logic
  - `NepalPublicHolidays` built-in provider (major Nepal public holidays, BS 2070–2100)
  - `CompositeHolidayProvider` to merge multiple providers
  - `StaticHolidayProvider` for quick one-off holiday lists
  - `show_holidays` option to highlight holidays visually without disabling
- **`widget_kwargs` on Form Fields** (Django):
  - `NepaliDateField` and `NepaliDateRangeField` accept `widget_kwargs` to pass dynamic options through to the widget
- **Template Tag Enhancements** (Django):
  - `{% nepali_date_picker %}` now supports `disable_past_dates`, `disable_weekends`, `disable_holidays`, `disabled_dates`, `disabled_days`, `show_tithi`, and `admin_theme`
- **Publish Workflow** (Makefile):
  - `make publish` — tag current version and push to GitHub (triggers CI)
  - `make publish-dry` — dry run of publish
  - `make publish-bump VERSION=X.Y.Z` — bump version across all packages
  - `make publish-clean` — delete a version tag locally and remotely

### Fixed
- **WASM Memory Leaks**: All `NepaliDate` WASM objects now properly freed. Fixed "memory access out of bounds" crashes in `renderDays()`, `selectDate()`, and other hot paths. Added tithi/weekday caching to avoid repeated WASM allocations.
- **Django Admin CSS Conflicts**: Picker now uses CSS isolation to prevent host CSS from breaking the picker layout.
- **UI Overflow**: Fixed `npd-next` button overflowing the picker container.

## [0.1.6] - 2026-02-06

### Added
- **Fiscal Year Support**: Integrated fiscal year and quarter logic into Django model fields and template tags.
- **Dynamic Themes**: Added live theme synchronization for the date picker based on `html[data-theme]`.
- **Digit Translation**: Restored localized numeral support for the date picker UI.
- **Version Automation**: Improved CI/CD pipeline to automate version bumps and asset building across Rust, Python, WASM, and Django packages.

## [1.0.0] - 2026-01-18

### Changed
- Promoted to stable 1.0.0 release for production use.
- Added "miti" to package keywords for better discovery.

### Added
- Comprehensive integration tests for public API verification.

## [0.1.0] - 2026-01-17

### Added
- Initial release of NPDateTime Rust library
- BS ↔ AD conversion (2000-2090 BS)
- Date formatting and parsing (strptime-like)
- Date arithmetic operations
- Nepali Fiscal Year logic and Quarter calculation
- Ordinal date support (to/from ordinal)
- Visual month calendar generator
- Python bindings via PyO3
- JavaScript/WASM bindings via wasm-bindgen
- Comprehensive test suite (69 tests, 100% passing)
- Benchmark suite showing <50ns lookup performance
- Professional documentation (User Guide, ROADMAP, etc.)

### Performance
- Lookup table access: 9-12 nanoseconds
- Date creation: 12 nanoseconds
- BS ↔ AD conversion: 6-8 microseconds
- Format operations: 98-640 nanoseconds

[Unreleased]: https://github.com/4mritGiri/npdatetime/compare/v0.2.5...HEAD
[0.2.5]: https://github.com/4mritGiri/npdatetime/compare/v0.1.6...v0.2.5
[0.1.6]: https://github.com/4mritGiri/npdatetime/compare/v0.1.0...v0.1.6
[0.1.0]: https://github.com/4mritGiri/npdatetime/releases/tag/v0.1.0
