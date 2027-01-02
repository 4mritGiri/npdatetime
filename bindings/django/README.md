# Django NPDateTime

**Nepali Date Field and Date Picker Widget for Django**

A Django package that provides custom model fields, form fields, and a modern date picker widget for working with Nepali (Bikram Sambat) dates. Powered by the high-performance [npdatetime](https://github.com/4mritGiri/npdatetime) library.

> **Future BS dates can change.** Nepal finalizes the calendar of each year only shortly before the year begins. Update
> npdatetime every year, or [use your own calendar data](#your-own-calendar-data). For contracts, store the AD date too.
> [More about future years](https://4mritgiri.github.io/npdatetime/accuracy/#future-years)

## Features

✨ **Custom Model Fields** - `NepaliDateField` and `NepaliDateTimeField` with direct access to fiscal year/quarter properties

✨ **Fiscal Year Support** - Built-in support for Nepali Fiscal Years (e.g., 2080/81) and quarters

🎨 **Beautiful Date Picker Widget** - Modern, responsive date picker with both BS and AD modes

🌐 **Bilingual Support** - English and Nepali language options

🔄 **Auto Conversion** - Seamless conversion between Bikram Sambat and Gregorian calendars

📝 **Template Tags & Filters** - Rich template tags for date formatting and conversion

⚡ **High Performance** - Built on Rust for maximum speed

🎯 **Django Integration** - Works seamlessly with Django's forms and admin

🔒 **Enterprise Options** - Disable past dates, weekends, holidays, specific dates/weekdays, and custom validation callbacks

## For Developers

If you're contributing to this package, the JavaScript/CSS files are synchronized from `../javascript/`. When you update the date picker:

```bash
# Run the build script to sync assets
python build_assets.py
# or
./build_assets.sh
```

This copies:
- `picker.js` → `static/npdt/js/picker.min.js`
- `picker.css` → `static/npdt/css/picker.css`
- `pkg/` → `static/npdt/js/pkg/`

## Installation

```bash
pip install django-npdt
# or with uv
uv add django-npdt
```

## Quick Start

### 1. Add to INSTALLED_APPS

```python
# settings.py
INSTALLED_APPS = [
    ...
    'npdt',
    ...
]
```

### 2. Use in Models

```python
from django.db import models
from npdt import NepaliDateField


class Person(models.Model):
    name = models.CharField(max_length=100)
    birth_date_bs = NepaliDateField()

    def __str__(self):
        return f"{self.name} - {self.birth_date_bs}"
```

### 3. Use in Forms

```python
from django import forms
from npdt import NepaliDateField, NepaliDatePickerWidget


class PersonForm(forms.Form):
    name = forms.CharField(max_length=100)
    birth_date = NepaliDateField(mode="BS", language="np", label="जन्म मिति")
```

### 4. Use Template Tags

```django
{% load nepali_date %}

<p>Birth Date (BS): {{ person.birth_date_bs }}</p>
<p>Birth Date (AD): {{ person.birth_date_bs|to_gregorian_date }}</p>
<p>Fiscal Year: {{ person.birth_date_bs.fiscal_year }}</p>
<p>Today in BS: {% nepali_date_today %}</p>
<p>Month: {{ 1|nepali_month_name:"np" }}</p>
<p>Inline Picker: {% nepali_date_picker "event_date" theme="dark" %}</p>
```

## Usage Guide

### Model Fields

#### NepaliDateField

Stores Nepali dates in `YYYY-MM-DD` format.

```python
from npdt.models import NepaliDateField


class Event(models.Model):
    event_name = models.CharField(max_length=200)
    event_date_bs = NepaliDateField(mode="BS", language="np")  # Configurable!
```

#### NepaliDateTimeField

Stores one timezone-aware instant in the database. With Django `USE_TZ=True`,
Django persists the value in UTC; the picker converts to and from the selected
local IANA timezone. `mode` chooses whether the field accepts and displays BS
or AD. The calendar toggle lets users browse either calendar without changing
the stored instant.

```python
from npdt.models import NepaliDateTimeField


class Meeting(models.Model):
    title = models.CharField(max_length=200)
    scheduled_at = NepaliDateTimeField(mode="BS", timezone_name="Asia/Kathmandu")
```

The form value `2081-01-01 09:30` is interpreted as Nepal time, converted to
UTC before persistence, and rendered back as Nepal time. Use an explicit IANA
timezone for cross-border deployments. Invalid and ambiguous daylight-saving
wall times are rejected instead of being silently changed.

`NepaliDateTimeField` now uses a database datetime column. Existing releases
that used its former text column must migrate their legacy values to UTC before
altering the column. Do this with a project-specific data migration because the
legacy value does not record its timezone.

### Form Fields and Widgets

#### Basic Date Picker

```python
from npdt.forms import NepaliDateField


class PersonForm(forms.Form):
    birth_date = NepaliDateField(
        mode="BS",  # calendar of the value: 'BS' or 'AD'
        language="en",  # 'np' or 'en'
    )
```

#### Advanced Configuration

```python
from npdt.widgets import NepaliDatePickerWidget


class EventForm(forms.Form):
    event_date = forms.CharField(
        widget=NepaliDatePickerWidget(
            mode="BS",
            language="np",
            theme="dark",
            show_today_button=True,
            show_clear_button=True,
            min_date="2080-01-01",
            max_date="2085-12-30",
        )
    )
```

#### Enterprise Configuration

```python
from npdt.widgets import NepaliDatePickerWidget


class LeaveForm(forms.Form):
    # Future dates only, no weekends or holidays
    leave_date = forms.CharField(
        widget=NepaliDatePickerWidget(
            mode="BS",
            disable_past_dates=True,
            disable_weekends=True,
            disable_holidays=True,
        )
    )
```

#### Using `widget_kwargs` with Form Fields

`NepaliDateField` and `NepaliDateRangeField` accept `widget_kwargs` to pass options through to the widget:

```python
from npdt.forms import NepaliDateField


class LeaveForm(forms.Form):
    start_date = NepaliDateField(
        mode="BS",
        widget_kwargs={
            "disable_past_dates": True,
            "disable_holidays": True,
            "disable_weekends": True,
            "show_tithi": True,
        },
    )
```

#### Date Range Picker

```python
from npdt.forms import NepaliDateRangeField


class ReportForm(forms.Form):
    report_period = NepaliDateRangeField(mode="BS", language="np")

    def clean_report_period(self):
        period = self.cleaned_data["report_period"]
        start_date, end_date = period.split(" to ")
        # Process date range
        return period
```

### Template Tags and Filters

Load the template tag library:

```django
{% load nepali_date %}
```

#### Convert Gregorian to Nepali

```django
{{ gregorian_date|to_nepali_date }}
{{ gregorian_date|to_nepali_date:"%Y/%m/%d" }}
```

#### Convert Nepali to Gregorian

```django
{{ nepali_date|to_gregorian_date }}
{{ nepali_date|to_gregorian_date:"%d/%m/%Y" }}
```

#### Format Nepali Date

```django
{{ "2081-01-15"|format_nepali_date:"%Y/%m/%d" }}
```

#### Get Month Name

```django
{{ 1|nepali_month_name }}        {# Baisakh #}
{{ 1|nepali_month_name:"np" }}   {# बैशाख #}
```

#### Convert to Nepali Numerals

```django
{{ 2081|to_nepali_number }}  {# २०८१ #}
```

#### Fiscal Year and Quarter

```django
{{ "2081-01-15"|fiscal_year }}     {# 2080/81 #}
{{ "2081-01-15"|fiscal_quarter }}  {# 3 #}
```

#### Get Today's Date

```django
{% nepali_date_today %}
{% nepali_date_today "%Y/%m/%d" %}
```

#### Inline Date Picker

```django
{% load nepali_date %}

{# Basic #}
{% nepali_date_picker "event_date" %}

{# With dynamic options #}
{% nepali_date_picker "event_date" disable_past_dates=True %}
{% nepali_date_picker "event_date" disable_weekends=True disable_holidays=True %}
{% nepali_date_picker "event_date" admin_theme=True %}
{% nepali_date_picker "event_date" show_tithi=True %}
```

### Widget Options

All of these are keyword arguments of `NepaliDatePickerWidget`, and work in
`widget_kwargs` and in `{% nepali_date_picker %}`.

#### Calendar and value

The server always receives `YYYY-MM-DD` in the calendar given by `mode`, whatever
the screen shows.

| Option | Default | Description |
|--------|---------|-------------|
| `mode` | `None` | Calendar of the submitted value: `'BS'` or `'AD'`. Left out, the value is AD and the picker shows BS first |
| `display_calendar` | `None` | Calendar shown first, if not the one above |
| `calendars` | `'both'` | `'both'`, `'bs'` or `'ad'`. The last two show and accept one calendar only |
| `include_time` | `False` | Hours and minutes with the date |

#### Display

| Option | Default | Description |
|--------|---------|-------------|
| `language` | `'en'` | `'np'` or `'en'` |
| `digits` | `'auto'` | `'auto'` follows the language, `'latin'` is always 0-9 |
| `format` | `None` | How the field shows a date. Default: Poush 16, 2083 and Dec 31, 2026; or a pattern such as `'%Y-%m-%d'` |
| `input_shows`, `day_box_shows` | `'one'` | `'both'` adds the other calendar's date |
| `show_calendar_switch` | `False` | BS/AD switch in the picker |
| `header_order` | `'year-month'` | Heading of the calendar. `'month-year'` puts the month before the year |
| `show_fiscal_quarter` | `True` | Weekday and fiscal quarter under the field |
| `show_placeholder` | `True` | An example date in an empty field that has no placeholder of its own |
| `show_input_today` | `True` | "Today" in an empty field, beside the calendar icon. Hidden when today cannot be chosen |
| `show_hint` | `True` | An example date under an empty field, when the placeholder does not show one |
| `week_start` | `0` | First day of the week, 0 = Sunday |
| `weekly_off` | `[0, 6]` | Days marked as weekly off |
| `show_holidays` | `True` | Mark holidays from the provider |
| `show_neighbour_days` | `True` | Days of the months before and after |
| `show_tithi` | `False` | Lunar day beside a date |
| `show_today_button`, `show_clear_button` | `True` | Buttons under the calendar |
| `close_on_select` | `True` | Close after a day is chosen |
| `density` | `'comfortable'` | or `'compact'` |
| `theme` | `'auto'` | `'auto'` follows the page's `data-theme`, else light; or `'light'`, `'dark'`, `'system'`, `'admin'` |
| `admin_theme` | `False` | Same as `theme='admin'` |

#### Allowed dates

These are checked in the browser and again on the server. A limit may be a
string, a `date` or a `NepaliDate`; a string is read in the calendar of `mode`.

| Option | Default | Description |
|--------|---------|-------------|
| `min_date`, `max_date` | `None` | First and last date |
| `disable_past_dates`, `disable_future_dates` | `False` | Nothing before, or after, today |
| `closed_periods` | `[]` | `(from, to, message)`, with `None` for no limit |
| `disabled_dates` | `[]` | Single dates |
| `disabled_days` | `[]` | Weekdays: `[0, 6]`, `"1-5"` or `"1-5,0"`. 0 = Sunday |
| `disable_weekends` | `False` | The days in `weekly_off` |
| `disable_holidays` | `False` | Holidays from the provider |
| `holiday_provider` | `NepalPublicHolidays` | Your own provider, see below |
| `on_date_disabled` | `'prevent'` | `'warn'` lets the browser accept such a date with a warning. The server still refuses it |

In the browser only:

| Option | Default | Description |
|--------|---------|-------------|
| `warn_non_working` | `False` | Warn on a holiday or weekly off and offer the next working day |
| `warn_unconfirmed` | `False` | Say so when the calendar of the BS year is not final yet. For maturity dates and contracts |
| `known_date` | `False` | For a date of birth: shows the age, and asks when a year could be BS or AD |
| `tenor_days`, `base_field` | `[]`, `None` | Buttons such as +90 days, counted from the field with that id or name. The date must be after it; check that again in your form's `clean()` |

```python
value_date = NepaliDateField(
    widget_kwargs={
        "disable_future_dates": True,
        "closed_periods": [(None, "2083-08-29", "Books are closed for this period")],
    }
)
maturity_date = NepaliDateField(
    widget_kwargs={"tenor_days": [30, 90, 180, 365], "base_field": "value_date", "warn_non_working": True, "warn_unconfirmed": True}
)
```

#### Fiscal periods

`NepaliDateRangeField(widget_kwargs={"kind": "period"})` offers fiscal months,
quarters and the whole year instead of days.

#### Settings for the whole project

```python
# settings.py
NPDT_DEFAULTS = {"language": "np", "calendars": "bs", "weekly_off": [6]}
NPDT_THEME = {
    "brand_color": "#8a1f3c",
    "holiday_color": "#a92b1d",
    "corners": "slight",  # "square", "round"
    "selected_day": "box",  # "pill"
    "month_year_style": "boxed",  # "filled", "plain"
    "shadow": "soft",  # "strong", "none"
}
```

`NPDT_DEFAULTS` takes the options under Display, `calendars` and
`display_calendar`. An option given to a widget wins.

#### Your own calendar data

When your organisation keeps the BS calendar itself, or a published year turns out
to be different, give the correct month lengths:

```python
# settings.py: any one of these
NPDT_CALENDAR = {"2083": [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30]}
NPDT_CALENDAR = BASE_DIR / "calendar.json"
NPDT_CALENDAR = "https://bank.example/api/bs-calendar"
NPDT_CALENDAR = "myapp.calendar.get_calendar"  # a function that returns any of these, or None
```

The JSON is

```json
{"2083": [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30]}
```

A list of `{"year": 2083, "months": [...]}` works too, and either form may be under
the key `"years"` of a larger document. Years that are left out stay as they are.

When the calendar of a later year is published and agrees with the built-in one, say that it is final. This can be the
only key, or stand beside the years:

```json
{"confirmed": 2084}
```

The data is checked first, and refused as a whole when a month does not have 29 to
32 days, or when a year became longer or shorter and the years after it, in the same
data, do not make up for it: every later date would silently move by a day.

The Rust library uses the data for every conversion on the server, and the widgets
hand it to the browser, so both agree. On an error the calendar stays as it was and
the reason is in the log (`npdt.calendar_data`).

- An address is asked once a day (`NPDT_CALENDAR_TTL`, in seconds) and the answer kept in
  Django's cache. The last good copy is used while the address does not answer.
- A function is asked before every request, so keep it fast. In a background task or a
  command call `npdt.calendar_data.sync()` first.
- `npdt.calendar_data.check(source)` returns the years that would change, or raises
  `ValueError` or `OSError`. Use it to validate a settings form.
- Dates that were saved as BS text are not converted again.

#### Loading the script

`{{ form.media }}` loads the picker. Without form media, add it yourself:

```html
<link rel="stylesheet" href="{% static 'npdt/css/picker.css' %}">
<script type="module" src="{% static 'npdt/js/picker.min.js' %}"></script>
```

### Holiday Provider System

The widget includes an extensible holiday provider system for defining which dates should be treated as holidays.

#### Built-in: NepalPublicHolidays

Covers major Nepal public holidays for BS years 1975–2100. Automatically used when `disable_holidays=True` and no custom provider is specified.

Festival dates are calculated from the lunar calendar and were compared with published calendars for 2075–2083. The government announces each year's list, and can choose the neighbouring day, so check later years against it before you rely on them.

```python
from npdt.widgets import NepaliDatePickerWidget

widget = NepaliDatePickerWidget(
    disable_holidays=True,  # Uses NepalPublicHolidays by default
)
```

#### Custom Holiday Provider

Subclass `HolidayProvider` to define your organization's holidays:

```python
from npdt.holidays import HolidayProvider, HolidayDate


class MyCompanyHolidays(HolidayProvider):
    def get_holidays(self, year, month=None):
        return [
            HolidayDate("2082-01-01", "Company Foundation Day", name_np="कम्पनी स्थापना दिवस"),
            HolidayDate("2082-06-15", "Annual Retreat", type="optional"),
        ]


widget = NepaliDatePickerWidget(
    holiday_provider=MyCompanyHolidays(),
    disable_holidays=True,
)
```

#### CompositeHolidayProvider

Merge multiple providers (e.g., public holidays + company holidays):

```python
from npdt.holidays import CompositeHolidayProvider, NepalPublicHolidays

provider = CompositeHolidayProvider(
    NepalPublicHolidays(),
    MyCompanyHolidays(),
)

widget = NepaliDatePickerWidget(
    holiday_provider=provider,
    disable_holidays=True,
    show_holidays=True,
)
```

#### StaticHolidayProvider

Quick one-off configuration without writing a full class:

```python
from npdt.holidays import StaticHolidayProvider

provider = StaticHolidayProvider(
    ["2082-01-01", "2082-09-03"],
    name="Bank Holiday",
)

widget = NepaliDatePickerWidget(
    holiday_provider=provider,
    disable_holidays=True,
)
```

### Django Admin Integration

The date picker automatically integrates with Django admin. Use `admin_theme=True` to match Django admin's styling:

```python
from django.contrib import admin
from npdt.widgets import NepaliDatePickerWidget


@admin.register(Person)
class PersonAdmin(admin.ModelAdmin):
    list_display = ["name", "birth_date_bs"]
    fields = ["name", "birth_date_bs"]
```

For explicit admin theme on individual widgets:

```python
class PersonForm(forms.ModelForm):
    class Meta:
        model = Person
        fields = ["name", "birth_date_bs"]
        widgets = {
            "birth_date_bs": NepaliDatePickerWidget(
                admin_theme=True,
                disable_holidays=True,
            ),
        }
```

## Examples

### Complete Model Example

```python
from django.db import models
from npdt.models import NepaliDateField, NepaliDateTimeField


class Employee(models.Model):
    name = models.CharField(max_length=100)
    join_date_bs = NepaliDateField(help_text="Joining date in BS")
    birth_date_bs = NepaliDateField(blank=True, null=True)
    last_login_bs = NepaliDateTimeField(blank=True, null=True)

    class Meta:
        ordering = ["-join_date_bs"]

    def __str__(self):
        return f"{self.name} (Joined: {self.join_date_bs})"
```

### ModelForm Example

```python
from django import forms
from npdt.widgets import NepaliDatePickerWidget
from .models import Employee


class EmployeeForm(forms.ModelForm):
    class Meta:
        model = Employee
        fields = ["name", "join_date_bs", "birth_date_bs"]
        widgets = {
            "join_date_bs": NepaliDatePickerWidget(mode="BS", language="np", theme="light"),
            "birth_date_bs": NepaliDatePickerWidget(mode="BS", language="np"),
        }
```

### Production Example: Banking Form

```python
from django import forms
from npdt.widgets import NepaliDatePickerWidget


class FacilityForm(forms.ModelForm):
    class Meta:
        model = CustomerFacility
        fields = ["reference", "initiated_date", "approval_date"]
        widgets = {
            "initiated_date": NepaliDatePickerWidget(
                mode="AD",
                disable_holidays=True,
            ),
            "approval_date": NepaliDatePickerWidget(
                disable_holidays=True,
            ),
        }
```

### Converting BS ↔ AD in Forms

When storing AD dates in the database but displaying BS in the picker:

```python
from django import forms
from npdt.widgets import NepaliDatePickerWidget


class MyForm(forms.ModelForm):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        # Convert AD dates to BS for initial display
        for date_field in ("initiated_date", "approval_date"):
            if date_field in self.fields and self.initial.get(date_field):
                try:
                    from npdatetime import NepaliDate

                    ad_val = self.initial[date_field]
                    if hasattr(ad_val, "year"):
                        np_date = NepaliDate.from_gregorian(ad_val.year, ad_val.month, ad_val.day)
                        self.initial[date_field] = str(np_date)
                except Exception:
                    pass

    def _clean_bs_date(self, field_name):
        """Convert BS date string from picker to AD date for the model."""
        value = self.cleaned_data.get(field_name)
        if not value:
            return value
        if hasattr(value, "year") and not isinstance(value, str):
            return value
        try:
            from npdatetime import NepaliDate
            import datetime

            parts = [int(p) for p in str(value).split("-")]
            np_date = NepaliDate(parts[0], parts[1], parts[2])
            gy, gm, gd = np_date.to_gregorian()
            return datetime.date(gy, gm, gd)
        except Exception:
            raise forms.ValidationError(f"Invalid BS date format for {field_name}.")

    def clean_initiated_date(self):
        return self._clean_bs_date("initiated_date")
```

### Template Example

```django
{% load nepali_date %}
<!DOCTYPE html>
<html>
<head>
    <title>Employee Details</title>
</head>
<body>
    <h1>{{ employee.name }}</h1>
    
    <div>
        <strong>Join Date (BS):</strong> 
        {{ employee.join_date_bs|format_nepali_date:"%Y/%m/%d" }}
    </div>
    
    <div>
        <strong>Join Date (AD):</strong> 
        {{ employee.join_date_bs|to_gregorian_date:"%B %d, %Y" }}
    </div>
    
    <div>
        <strong>Birth Month:</strong>
        {{ employee.birth_date_bs|slice:":7"|last|int|nepali_month_name:"np" }}
    </div>
</body>
</html>
```

## Requirements

- Python >= 3.9
- Django >= 3.2
- npdatetime >= 0.3.0

## Browser Support

- Chrome/Edge (latest)
- Firefox (latest)
- Safari (latest)
- Mobile browsers (iOS Safari, Chrome Mobile)

## License

MIT License - see LICENSE file for details

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## Credits

Built on top of:
- [npdatetime(Rust)](https://github.com/4mritGiri/npdatetime) - High-performance Nepali datetime library (Rust)

## Support

For bugs and feature requests, please open an issue on [GitHub](https://github.com/4mritGiri/npdatetime/issues).
