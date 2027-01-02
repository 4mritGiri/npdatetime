---
title: Nepali dates in Django
description: Bikram Sambat model and form fields, a date picker widget, public holidays, closed periods and template tags for Django.
---

# Django

`django-npdt` has model and form fields, a date picker that also works in the admin, Nepal's public holidays and
template tags. It is tested with Django 3.2 to 6.1.

--8<-- "docs/includes/future.md"

## Install

```bash
pip install django-npdt
```

```python
# settings.py
INSTALLED_APPS += ["npdt"]
```

## Forms

```python
from django import forms
from npdt.forms import NepaliDateField, NepaliDateRangeField, NepaliDateTimeField


class PostingForm(forms.Form):
    value_date = NepaliDateField(
        widget_kwargs={
            "disable_future_dates": True,
            "closed_periods": [(None, "BS:2083-08-29", "Books are closed for this period")],
        }
    )
    birth_date = NepaliDateField(mode="BS", language="np", widget_kwargs={"known_date": True})
    period = NepaliDateRangeField(mode="BS", widget_kwargs={"kind": "period"})
    meeting = NepaliDateTimeField(mode="BS", timezone_name="Asia/Kathmandu")
```

```django
{{ form.media }}
<form method="post">
  {% csrf_token %}
  {{ form.as_p }}
  <button>Save</button>
</form>
```

`cleaned_data` has:

| Field | Type |
|---|---|
| `NepaliDateField` | Text, `"2083-09-16"`, in the calendar of `mode` (AD when left out) |
| `NepaliDateRangeField` | Text, `"2083-09-01 to 2083-09-30"` |
| `NepaliDateTimeField` | A `datetime` in UTC |

Limits such as closed periods, holidays and first and last date are checked again on the server. See all
[options](options.md).

## Your own `DateField`

To keep a normal Django `DateField` and only change what people see, use the widget. It sends AD:

```python
from django import forms
from npdt.widgets import NepaliDatePickerWidget


class InvoiceForm(forms.Form):
    due = forms.DateField(widget=NepaliDatePickerWidget())
```

The same works in `Meta.widgets` of a `ModelForm`. This is the best choice for most projects: the database holds real
dates.

## Models

```python
from django.db import models
from npdt.models import NepaliDateField, NepaliDateTimeField


class Employee(models.Model):
    name = models.CharField(max_length=100)
    joined_bs = NepaliDateField(mode="BS")
    last_seen = NepaliDateTimeField(mode="BS", timezone_name="Asia/Kathmandu")
```

`NepaliDateField` stores text, `YYYY-MM-DD`. `NepaliDateTimeField` stores a real datetime in UTC.

## Holidays

```python
from npdt.holidays import CompositeHolidayProvider, HolidayDate, HolidayProvider, NepalPublicHolidays
from npdt.widgets import NepaliDatePickerWidget


class CompanyHolidays(HolidayProvider):
    def get_holidays(self, year, month=None):
        return [HolidayDate(f"{year}-01-15", "Foundation day", name_np="स्थापना दिवस")]


widget = NepaliDatePickerWidget(
    mode="BS",
    disable_holidays=True,
    holiday_provider=CompositeHolidayProvider(NepalPublicHolidays(), CompanyHolidays()),
)
```

Public holidays are marked by default. `disable_holidays` also refuses them.

!!! note
    Festival dates are calculated from the lunar calendar, and were compared with published calendars for BS 2075 to
    2083. The government announces each year's list and can choose the neighbouring day. Check later years against it,
    and add a day that differs with a provider of your own, as above.

## Settings for the whole project

```python
# settings.py
NPDT_DEFAULTS = {"language": "np", "calendars": "bs", "weekly_off": [6]}
NPDT_THEME = {"brand_color": "#8a1f3c", "corners": "slight"}
NPDT_CALENDAR = BASE_DIR / "calendar.json"  # only if you keep your own calendar
```

An option given to a field wins. For `NPDT_CALENDAR` see [your own calendar](accuracy.md#use-your-own-calendar).

## Templates

```django
{% load nepali_date %}

{{ invoice.due|to_nepali_date }}                {# AD to BS: 2083-09-16 #}
{{ invoice.due|to_nepali_date:"%d %B %Y" }}     {# 16 Poush 2083 #}
{{ "2083-09-16"|to_gregorian_date }}            {# 2026-12-31 #}
{{ "2083-09-16"|fiscal_year }}                  {# 2083/84 #}
{{ 2083|to_nepali_number }}                     {# २०८३ #}
{% nepali_date_today %}
```

## Admin

Use the widget in the form of your `ModelAdmin`. `theme="admin"` takes the colour of the admin's buttons.

```python
from django.contrib import admin
from django.db import models
from npdt.widgets import NepaliDatePickerWidget


class InvoiceAdmin(admin.ModelAdmin):
    formfield_overrides = {models.DateField: {"widget": NepaliDatePickerWidget(theme="admin")}}
```
