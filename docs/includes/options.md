## Kind of field

| JavaScript | Django | Values | Default | What it does |
|---|---|---|---|---|
| `kind` | `kind` | `"date"` One date<br>`"range"` Date range<br>`"period"` Fiscal period | `"date"` | Kind of field |
| `mode` | `mode` | `"BS"` BS<br>`"AD"` AD | `null` | Calendar of the submitted value |
| `calendars` | `calendars` | `"both"` BS and AD<br>`"bs"` BS only<br>`"ad"` AD only | `"both"` | Calendars |
| `displayCalendar` | `display_calendar` | `"BS"` BS<br>`"AD"` AD | `null` | Calendar shown first |
| `includeTime` | `include_time` | true or false | `false` | Hours and minutes. For one date only |

## Input

| JavaScript | Django | Values | Default | What it does |
|---|---|---|---|---|
| `language` | `language` | `"en"` English<br>`"np"` नेपाली | `"en"` | Language |
| `digits` | `digits` | `"auto"` Follow language<br>`"latin"` Always 0-9 | `"auto"` | Digits |
| `format` | `format` | text | `"long"` | Date format. long, or a pattern of %Y %m %d %B %b %A |
| `inputShows` | `input_shows` | `"one"` One date<br>`"both"` Both dates | `"one"` | Input shows |
| `showFiscalQuarter` | `show_fiscal_quarter` | true or false | `true` | Weekday and fiscal quarter under the field |
| `showPlaceholder` | `show_placeholder` | true or false | `true` | Example date as placeholder |
| `showHint` | `show_hint` | true or false | `true` | Example date under an empty field. When the placeholder does not show one |
| `showInputToday` | `show_input_today` | true or false | `true` | Today inside an empty field |

## Calendar

| JavaScript | Django | Values | Default | What it does |
|---|---|---|---|---|
| `dayBoxShows` | `day_box_shows` | `"one"` One date<br>`"both"` Both dates | `"one"` | Day box shows |
| `showCalendarSwitch` | `show_calendar_switch` | true or false | `false` | BS/AD switch |
| `headerOrder` | `header_order` | `"year-month"` Year, then month<br>`"month-year"` Month, then year | `"year-month"` | Calendar heading |
| `weekStart` | `week_start` | `0` Sunday<br>`1` Monday<br>`6` Saturday | `0` | Week starts |
| `weeklyOff` | `weekly_off` | list of weekdays, [0, 6] | `[0,6]` | Weekly off |
| `showNeighbourDays` | `show_neighbour_days` | true or false | `true` | Days of the months before and after |
| `showHolidays` | `show_holidays` | true or false | `true` | Mark holidays |
| `holidayNames` | `holidayNames` | {"2083-09-27": "Maghe Sankranti"} | `{}` | Holidays |
| `showTithi` | `show_tithi` | true or false | `false` | Tithi beside a date |
| `showTodayButton` | `show_today_button` | true or false | `true` | Today button |
| `showClearButton` | `show_clear_button` | true or false | `true` | Clear button |
| `closeOnSelect` | `close_on_select` | true or false | `true` | Close after a day is chosen |
| `position` | `position` | `"auto"` Where there is room<br>`"top"` Above, if it fits | `"auto"` | Calendar opens |

## Allowed dates

| JavaScript | Django | Values | Default | What it does |
|---|---|---|---|---|
| `minDate` | `min_date` | date, "BS:2083-01-01" | `null` | First date |
| `maxDate` | `max_date` | date, "BS:2083-01-01" | `null` | Last date |
| `disablePastDates` | `disable_past_dates` | true or false | `false` | No past dates |
| `disableFutureDates` | `disable_future_dates` | true or false | `false` | No future dates |
| `disableWeekends` | `disable_weekends` | true or false | `false` | No weekly off days |
| `disabledDays` | `disabled_days` | list of weekdays, [0, 6] | `[]` | Blocked weekdays |
| `disabledDates` | `disabled_dates` | list of dates, ["2083-09-20"] | `[]` | Blocked dates |
| `closedPeriods` | `closed_periods` | [{"from": date, "to": date, "message": text}], from or to may be left out | `[]` | Closed periods. Leave from or to empty for no limit |
| `onDateDisabled` | `on_date_disabled` | `"prevent"` Is refused<br>`"warn"` Gives a warning | `"prevent"` | A date that is not allowed |
| `warnNonWorking` | `warn_non_working` | true or false | `false` | Warn on a holiday or weekly off |
| `warnUnconfirmed` | `warn_unconfirmed` | true or false | `false` | Warn when the BS year is not final yet. For maturity dates and contracts |
| `knownDate` | `known_date` | true or false | `false` | Known date, such as a date of birth |
| `tenorDays` | `tenor_days` | list of numbers, [30, 90] | `[]` | Tenor buttons, in days |
| `baseField` | `base_field` | text | `null` | Count from the field named |

## Look

| JavaScript | Django | Values | Default | What it does |
|---|---|---|---|---|
| `theme` | `theme` | `"auto"` Follow the page<br>`"light"` Light<br>`"dark"` Dark<br>`"system"` Follow the device<br>`"admin"` Django admin | `"auto"` | Theme |
| `density` | `density` | `"comfortable"` Comfortable<br>`"compact"` Compact | `"comfortable"` | Density |
| `themeOptions.brandColor` | `NPDT_THEME["brand_color"]` | colour, "#1f5671" | `null` | Brand colour |
| `themeOptions.holidayColor` | `NPDT_THEME["holiday_color"]` | colour, "#1f5671" | `null` | Holiday colour |
| `themeOptions.corners` | `NPDT_THEME["corners"]` | `"slight"` Slight<br>`"square"` Square<br>`"round"` Round | `"slight"` | Corners |
| `themeOptions.selectedDay` | `NPDT_THEME["selected_day"]` | `"box"` Box<br>`"pill"` Pill | `"box"` | Selected day |
| `themeOptions.monthYearStyle` | `NPDT_THEME["month_year_style"]` | `"boxed"` Boxed<br>`"filled"` Filled<br>`"plain"` Plain | `"boxed"` | Month and year |
| `themeOptions.shadow` | `NPDT_THEME["shadow"]` | `"soft"` Soft<br>`"strong"` Strong<br>`"none"` None | `"soft"` | Shadow |

## Today and calendar data

| JavaScript | Django | Values | Default | What it does |
|---|---|---|---|---|
| `todayAD` |  | AD date, `"2026-12-31"` | `null` | Pretend today is. An AD date, for trying things here. It is not in the copied code |
| `timezone` | `timezone_name` | text | `null` | Time zone |
| `calendarData` | `NPDT_CALENDAR` | {"2083": [12 month lengths]} | `null` | Corrected BS month lengths. For the whole page |
