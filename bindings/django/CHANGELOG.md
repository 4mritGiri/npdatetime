# Changelog

## Unreleased

### Added
- `warn_unconfirmed`: under a date in a year whose calendar is not final yet, the field says that the date can still move by a day.
- `is_confirmed` of a date. `NPDT_CALENDAR` can have `"confirmed": 2084`, the last year that is final.

### Changed
- The heading of the calendar shows the year, then the month. For the month first, as before: `header_order="month-year"`.

## 0.3.0

### Fixed
- `{% nepali_date_today %}` is the date in Nepal. From midnight to 05:45 it was yesterday.

## 0.2.15

### Added
- The year can come before the month in the heading of the calendar: `header_order="year-month"`.

### Changed
- **The tithi of a day is the one at sunrise in Kathmandu**, as in a printed calendar. It was the one at 17:45, which
  is a different tithi on about half of all days. This is for `tithi()`, `tithi_details()` and the picker with `show_tithi`.
- Festivals in `NepalPublicHolidays` are calculated from more accurate tithi times. All days
  compared with published calendars (2075-2083) stay as they were; of the later forecasts some move by a day,
  for example Maha Nawami 2084.
- `NepalPublicHolidays` takes the festivals from `npdatetime.festivals()`, so all languages have the same days. Constitution
  Day is there from 2072, the year of the constitution, and no longer in earlier years. Shree Panchami 2042 moves by a day.
  The rules themselves (`FIXED_HOLIDAYS`, `FIXED_AD_HOLIDAYS`, `FESTIVALS`, `PUBLISHED`) are now in the Rust library. Add
  or correct a day with a provider of your own in a `CompositeHolidayProvider`.

### Fixed
- With `show_fiscal_quarter=False`, the field no longer keeps an empty line under it.
- An AD date in 1918 or 2044, the first and last years, is read as AD. It was taken for a BS date.

## 0.2.14

### Added
- **Your own calendar data.** Corrected BS month lengths, kept by a bank for example,
  can be given as JSON or as the address of a JSON document. The Rust library checks
  them and then uses them for every conversion, on the server and in the browser:
  `NPDT_CALENDAR`. Data that cannot be
  right is refused and the calendar stays as it was.
- An empty field shows an example date as its placeholder ("Start date" and "End date"
  in a range), unless it has a placeholder of its own: `show_placeholder`.
- "Today" inside an empty field, beside the calendar icon. It is not shown when today
  cannot be chosen, in a range or for a date of birth: `show_input_today`.
- A date field in Django admin keeps its width when it is empty.

### Changed
- Dates read Poush 16, 2083 and Dec 31, 2026 by default.
- The example date under an empty field is shown only when the placeholder does not show one.
- Conversions look up the start of the year instead of adding up all years: about 50
  times faster from BS to AD, 90 times from AD to BS and 400 times for `add_days`.

## 0.2.13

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
- `NepaliDatePicker.replaceDateInputs(options, selector)` gives every
  `<input type="date">` of a page this picker, including inputs added later. They
  still submit an AD date.
- A field is hidden when the page hides its original input.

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
- `{{ form.media }}` loads the script as a module, on Django 3.2 too; as a plain
  script it could not run.
- `NepaliDateRangeWidget` renders its inputs, and `{% nepali_date_picker %}` starts
  a picker and escapes its options.
- Arrow keys move in the calendar, which is one Tab stop instead of 42.
- Listeners are removed when a picker is destroyed or its input leaves the page.

- `NepaliDateTimeField` now extends Django's `DateTimeField` and stores UTC-aware
  instants rather than calendar text. A field accepts BS or AD values in its
  configured IANA timezone and renders the same instant in that timezone.
- Date-time pickers receive the server-local date and time, so their defaults and
  date restrictions are independent of the browser timezone.
- Supports Django 6.1 and Python 3.15. Supported range is now Python 3.9–3.15
  (3.8 is end-of-life and dropped, along with the `backports.zoneinfo` dependency).
- Fixed `ImportError` on Python 3.9/3.10: `datetime.UTC` only exists on 3.11+.

All notable changes to django-npdt will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.2.5] - 2025-07-XX

### Added
- **Dynamic Disabling Options**:
  - `disabled_dates` — disable specific dates (list of YYYY-MM-DD strings)
  - `disabled_days` — disable specific weekdays (list, range `"1-5"`, or mixed `"1-5,0"`)
  - `disable_past_dates` — disable all dates before today (future-only selection)
  - `disable_weekends` — disable weekends (Saturday in BS, Sunday in AD)
  - `disable_holidays` — disable holidays from the holiday provider
  - `on_date_disabled` — behavior when disabled date is selected (`'prevent'` or `'warn'`)
- **Holiday Provider System**:
  - `HolidayProvider` base class for custom holiday logic
  - `NepalPublicHolidays` built-in provider covering major Nepal public holidays (BS 2070–2100)
  - `CompositeHolidayProvider` to merge multiple providers
  - `StaticHolidayProvider` for quick one-off holiday lists
  - `HolidayDate` data class with `name`, `name_np`, and `type` fields
  - `show_holidays` option to highlight holidays visually (without disabling)
  - `holiday_provider` option for custom providers
  - `holidayNames` passed to JS picker for holiday tooltips
- **Django Admin Theme**:
  - `theme='admin'` option matching Django admin's color palette and font stack
  - `admin_theme=True` shortcut for `theme='admin'`
  - CSS isolation (`.npd-picker *` reset, `!important` overrides) to prevent admin CSS conflicts
- **Tithi on Hover**:
  - `show_tithi` option to display lunar tithi when hovering over a date
  - Tithi cached per month for performance
- **`widget_kwargs` on Form Fields**:
  - `NepaliDateField` and `NepaliDateRangeField` accept `widget_kwargs` to pass dynamic options through to the widget
- **Template Tag Enhancements**:
  - `{% nepali_date_picker %}` now supports `disable_past_dates`, `disable_weekends`, `disable_holidays`, `disabled_dates`, `disabled_days`, `show_tithi`, and `admin_theme`

### Fixed
- **WASM Memory Leaks**: All `NepaliDate` WASM objects are now properly freed after use. Fixed "memory access out of bounds" crashes in `renderDays()`, `selectDate()`, and other methods.
- **Django Admin CSS Conflicts**: Picker now uses CSS isolation (`isolation: isolate`, full descendant reset, `!important` overrides) to prevent host CSS from leaking in.
- **UI Overflow**: Fixed `npd-next` button overflowing the picker container with `overflow: hidden`, `min-width: 0`, and `flex-shrink` adjustments.

## [0.1.6] - 2026-02-06

### Added
- **Fiscal Year Support**:
  - New template filters: `fiscal_year` and `fiscal_quarter`.
  - Direct access to fiscal properties on model instances (e.g., `obj.date_field.fiscal_year`).
- **Dynamic Theme Synchronization**:
  - The date picker now automatically syncs with `html[data-theme]` when set to `auto`.
  - Added explicit light/dark theme overrides.
- **Improved Template Tags**:
  - Fixed `{% load nepali_date %}` by moving logic to a dedicated module.
  - Added new `{% nepali_date_picker %}` inclusion tag for inline usage.
  - Added missing `inline_picker.html` template.
- **Date Picker Refinements**:
  - Improved placeholders with format hints (e.g., "YYYY-MM-DD").
  - Restored localized numeral support in the UI while keeping standard input format.

## [0.1.0] - 2026-02-04

### Added
- Initial release of django-npdt
- Custom model fields:
  - `NepaliDateField` for storing Nepali dates
  - `NepaliDateTimeField` for storing Nepali dates with time
- Custom form fields:
  - `NepaliDateField` with validation
  - `NepaliDateTimeField` with validation
  - `NepaliDateRangeField` for date ranges
- Custom widgets:
  - `NepaliDatePickerWidget` with rich features
  - `NepaliDateRangeWidget` for selecting date ranges
- Template tags and filters:
  - `to_nepali_date` - Convert Gregorian to Nepali
  - `to_gregorian_date` - Convert Nepali to Gregorian
  - `format_nepali_date` - Format Nepali dates
  - `nepali_month_name` - Get month names
  - `to_nepali_number` - Convert to Nepali numerals
  - `nepali_date_today` - Get today's Nepali date
- Utility functions for date conversion and validation
- Django admin integration
- Bilingual support (English and Nepali)
- Multiple theme support (auto, light, dark)
- Comprehensive documentation and examples

[Unreleased]: https://github.com/4mritGiri/npdatetime/compare/v0.2.5...HEAD
[0.2.5]: https://github.com/4mritGiri/npdatetime/compare/v0.1.6...v0.2.5
[0.1.6]: https://github.com/4mritGiri/npdatetime/compare/v0.1.0...v0.1.6
[0.1.0]: https://github.com/4mritGiri/npdatetime/releases/tag/v0.1.0
