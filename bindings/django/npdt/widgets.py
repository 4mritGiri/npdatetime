"""Custom widgets for Nepali date picker.

Provides enterprise-grade, fully reusable date picker widgets with
dynamic configuration options for disabling dates, holidays, past
dates, specific weekdays, and custom validation callbacks.
"""

import datetime as dt
import json
import re
from datetime import datetime
from datetime import timezone as datetime_timezone
from zoneinfo import ZoneInfo

import django
import npdatetime
from django import forms
from django.conf import settings
from django.core.exceptions import ImproperlyConfigured, ValidationError
from django.forms.widgets import Input
from django.templatetags.static import static
from django.utils import timezone
from django.utils.html import format_html

from .holidays import HolidayProvider, NepalPublicHolidays

UTC = datetime_timezone.utc  # datetime.UTC needs Python 3.11+


def _normalize_disabled_days(value):
    """Normalize disabled_days to a list of ints.

    Accepts multiple formats:
    - list[int]: [0, 6] -> [0, 6]
    - str comma-separated: "0,6" -> [0, 6]
    - str range: "1-5" -> [1, 2, 3, 4, 5]
    - str mixed: "1-5,0" -> [1, 2, 3, 4, 5, 0]
    - None: -> []

    Weekday convention: 0=Sunday, 1=Monday, ..., 6=Saturday
    """
    if not value:
        return []

    if isinstance(value, (list, tuple)):
        return [int(d) for d in value]

    if isinstance(value, str):
        result = []
        for part in value.split(","):
            part = part.strip()
            if not part:
                continue
            if "-" in part:
                try:
                    start, end = part.split("-", 1)
                    start, end = int(start.strip()), int(end.strip())
                    result.extend(range(start, end + 1))
                except (ValueError, TypeError):
                    continue
            else:
                try:
                    result.append(int(part))
                except (ValueError, TypeError):
                    continue
        return result

    return []


class ModuleScript(str):
    """A media path loaded with type="module", which the picker needs."""

    if django.VERSION >= (4, 1):

        def __html__(self):
            return format_html(
                '<script type="module" src="{}"></script>', static(str(self))
            )

    else:
        # Older Django always writes <script src="{path}"></script>, so the path brings the attribute.

        def startswith(self, *args):
            return True  # "already a full URL": Django then leaves this object as it is

        def __html__(self):
            return format_html('{}" type="module', static(str(self)))


# Widget option: (option of picker.js, default). Any of them, and language,
# format, theme, show_today_button, show_clear_button and show_holidays, can be
# set for the whole project in settings.NPDT_DEFAULTS.
PICKER_OPTIONS = {
    "kind": ("kind", "date"),
    "calendars": ("calendars", "both"),
    "display_calendar": ("displayCalendar", None),
    "input_shows": ("inputShows", "one"),
    "day_box_shows": ("dayBoxShows", "one"),
    "show_calendar_switch": ("showCalendarSwitch", False),
    "header_order": ("headerOrder", "year-month"),
    "digits": ("digits", "auto"),
    "show_fiscal_quarter": ("showFiscalQuarter", True),
    "show_hint": ("showHint", True),
    "show_placeholder": ("showPlaceholder", True),
    "show_input_today": ("showInputToday", True),
    "week_start": ("weekStart", 0),
    "weekly_off": ("weeklyOff", [0, 6]),
    "show_neighbour_days": ("showNeighbourDays", True),
    "close_on_select": ("closeOnSelect", True),
    "density": ("density", "comfortable"),
    "disable_future_dates": ("disableFutureDates", False),
    "closed_periods": ("closedPeriods", []),
    "warn_non_working": ("warnNonWorking", False),
    "warn_unconfirmed": ("warnUnconfirmed", False),
    "known_date": ("knownDate", False),
    "tenor_days": ("tenorDays", []),
    "base_field": ("baseField", None),
}
PICKER_CHOICES = {
    "kind": ("date", "range", "period"),
    "calendars": ("both", "bs", "ad"),
    "display_calendar": (None, "BS", "AD"),
    "input_shows": ("one", "both"),
    "day_box_shows": ("one", "both"),
    "digits": ("auto", "latin"),
    "header_order": ("year-month", "month-year"),
    "week_start": tuple(range(7)),
    "density": ("comfortable", "compact"),
}
SHARED_DEFAULTS = {
    "language": "en",
    "format": None,
    "theme": "auto",
    "show_today_button": True,
    "show_clear_button": True,
    "show_holidays": True,
}
THEME_OPTIONS = {
    "brand_color": "brandColor",
    "holiday_color": "holidayColor",
    "corners": "corners",
    "selected_day": "selectedDay",
    "month_year_style": "monthYearStyle",
    "shadow": "shadow",
}


def _project_defaults():
    defaults = getattr(settings, "NPDT_DEFAULTS", {})
    unknown = set(defaults) - set(PICKER_OPTIONS) - set(SHARED_DEFAULTS)
    if unknown:
        raise ImproperlyConfigured(
            f"Unknown NPDT_DEFAULTS option: {', '.join(sorted(unknown))}"
        )
    return defaults


def _project_theme():
    theme = getattr(settings, "NPDT_THEME", {})
    unknown = set(theme) - set(THEME_OPTIONS)
    if unknown:
        raise ImproperlyConfigured(
            f"Unknown NPDT_THEME option: {', '.join(sorted(unknown))}"
        )
    return {THEME_OPTIONS[key]: value for key, value in theme.items()}


def _date_text(value):
    """A date limit for picker.js. Date objects say which calendar they are in."""
    if isinstance(value, dt.date):
        return f"AD:{value:%Y-%m-%d}"
    if all(hasattr(value, part) for part in ("year", "month", "day")):  # NepaliDate
        return f"BS:{value.year:04d}-{value.month:02d}-{value.day:02d}"
    return value


def _exact(year, month, day, calendar):
    """The Gregorian date, or None if it does not exist in ``calendar`` or is out of range."""
    try:
        if calendar == "AD":
            return dt.date(year, month, day) if 1919 <= year <= 2043 else None
        from npdatetime import NepaliDate

        return dt.date(*NepaliDate(year, month, day).to_gregorian())
    except (
        Exception
    ):  # the Rust library raises its own types for dates that do not exist
        return None


def _to_date(value, first):
    """Gregorian date of a "YYYY-MM-DD" string read in calendar ``first``.

    The other calendar is used only when the date does not exist in the first
    one (2083 is never AD). "BS:2083-01-01" names the calendar outright.
    """
    match = re.match(
        r"(?:(BS|AD):)?(\d{4})-(\d{1,2})-(\d{1,2})", str(_date_text(value) or "")
    )
    if not match:
        return None
    parts = [int(part) for part in match.groups()[1:]]
    if match[1]:
        return _exact(*parts, match[1])
    return _exact(*parts, first) or _exact(*parts, "AD" if first == "BS" else "BS")


def _to_date_near(value, first, today):
    """As ``_to_date``, for lists such as holidays that may be in either calendar.

    BS and AD years are 57 apart, so a reading within ten years of today wins
    when the first reading is nowhere near it. picker.js does the same.
    """

    def near(date):
        return date is not None and abs((date - today).days) < 3653

    date = _to_date(value, first)
    text = str(_date_text(value))
    if near(date) or text.startswith(("BS:", "AD:")):
        return date
    other = _to_date(f"{'AD' if first == 'BS' else 'BS'}:{text}", first)
    return other if near(other) else date


class NepaliDatePickerWidget(Input):
    """A widget that renders a Nepali date picker.

    Supports dynamic configuration for enterprise use cases:
    - Disable specific dates (holidays, blackout dates)
    - Disable past dates (future-only selection)
    - Disable specific weekdays (e.g., Saturdays)
    - Custom holiday providers
    - Custom date-disabled callbacks
    - Django admin theme integration

    Args:
        mode (str): Calendar of the submitted value, 'BS' or 'AD'. When it is
            left out the value is AD and the picker shows BS first; when it is
            given, that calendar is also the one shown first.
        display_calendar (str): Calendar shown first, if not the one above.
        calendars (str): 'both', 'bs' or 'ad'. The last two show one calendar only.
        kind (str): 'date'. Use NepaliDateRangeWidget for 'range' and 'period'.
        language (str): 'np' for Nepali or 'en' for English. Default: 'en'
        digits (str): 'auto' follows the language, 'latin' is always 0-9.
        include_time (bool): Whether to include time selection. Default: False
        format (str): How the field shows a date, such as '%Y-%m-%d'. Default:
            Poush 16, 2083 for BS and Dec 31, 2026 for AD. The submitted value is
            always YYYY-MM-DD.
        input_shows, day_box_shows (str): 'one' calendar or 'both'.
        show_calendar_switch (bool): BS/AD switch in the picker. Default: False
        header_order (str): 'year-month' or 'month-year', the heading of the
            calendar. Default: 'year-month'
        show_fiscal_quarter (bool): Weekday and fiscal quarter under the field.
        show_placeholder (bool): An example date in an empty field that has no
            placeholder of its own. Default: True
        show_hint (bool): An example date under an empty field, when the
            placeholder does not show one. Default: True
        show_input_today (bool): "Today" in an empty field, beside the calendar
            icon. Default: True
        week_start (int): First day of the week. Default: 0 (Sunday)
        weekly_off (list[int] | str): Days marked as weekly off. Default: [0, 6]
        show_neighbour_days (bool): Days of the months before and after.
        close_on_select (bool): Close after a day is chosen. Default: True
        density (str): 'comfortable' or 'compact'.
        theme (str): 'auto' (follow the page), 'light', 'dark', 'system' or
            'admin' (follow the page and use its button colour). Default: 'auto'
        show_today_button (bool): Show the "Today" button. Default: True
        show_clear_button (bool): Show the "Clear" button. Default: True
        min_date, max_date (str | date | NepaliDate): First and last selectable
            date. A string is read in the calendar of ``mode``.
        closed_periods (list): (from, to, message) for dates that are closed, such
            as (None, '2083-08-29', 'Books are closed'). None means no limit.
        disable_future_dates (bool): Disable all dates after today.
        warn_unconfirmed (bool): Say so when the calendar of the BS year is not
            final yet, so the date can still move by a day. Default: False
        warn_non_working (bool): Warn on a holiday or weekly off and offer the
            next working day.
        known_date (bool): For a date of birth: shows the age, and asks when a
            year could be BS or AD.
        tenor_days (list[int]): Buttons such as +90 days, in place of Today.
        base_field (str): Id or name of the date field that tenors count from.
            The date must be after it. Check that again in your form's clean().
        disabled_dates (list[str]): List of date strings to disable (YYYY-MM-DD)
        disabled_days (list[int] | str): Weekday indices to disable.
            Supports: list [0,6], range "1-5" (Mon-Fri), mixed "1-5,0".
            0=Sunday, 1=Monday, ..., 6=Saturday
        disable_past_dates (bool): Disable all dates before today. Default: False
        disable_holidays (bool): Disable holidays from holiday_provider. Default: False
        holiday_provider (HolidayProvider): Provider for holiday data.
            Default: NepalPublicHolidays when disable_holidays=True
        show_holidays (bool): Highlight holidays visually (without disabling). Default: True
        disable_weekends (bool): Disable the days in ``weekly_off``. Default: False
        on_date_disabled (str): Behavior when a disabled date is selected:
            'prevent' - prevent selection entirely (default)
            'warn' - allow selection with a warning
        show_tithi (bool): Show lunar tithi on date hover. Default: False
        admin_theme (bool): Alias for theme='admin'. Default: False

    Example::

        # Future dates only, no weekends
        widget = NepaliDatePickerWidget(
            disable_past_dates=True,
            disable_weekends=True,
        )

        # Custom holidays + disabled dates
        widget = NepaliDatePickerWidget(
            disabled_dates=['2082-01-15', '2082-06-20'],
            holiday_provider=MyCompanyHolidays(),
            disable_holidays=True,
        )

        # Admin theme
        widget = NepaliDatePickerWidget(admin_theme=True)
    """

    input_type = "text"
    template_name = "npdt/widgets/picker.html"

    class Media:
        css = {"all": ("npdt/css/picker.css",)}
        js = (ModuleScript("npdt/js/picker.min.js"),)

    def __init__(
        self,
        attrs=None,
        mode=None,
        language=None,
        include_time=False,
        format=None,
        theme=None,
        show_today_button=None,
        show_clear_button=None,
        min_date=None,
        max_date=None,
        disabled_dates=None,
        disabled_days=None,
        disable_past_dates=False,
        disable_holidays=False,
        holiday_provider=None,
        show_holidays=None,
        disable_weekends=False,
        on_date_disabled="prevent",
        show_tithi=False,
        admin_theme=False,
        timezone_name=None,
        **kwargs,
    ):
        super().__init__(attrs)

        project = _project_defaults()

        def resolve(name, given, default):
            return given if given is not None else project.get(name, default)

        for name, (_, default) in PICKER_OPTIONS.items():
            value = resolve(name, kwargs.pop(name, None), default)
            if name in PICKER_CHOICES and value not in PICKER_CHOICES[name]:
                raise ValueError(
                    f"{name} must be one of {PICKER_CHOICES[name]}, not {value!r}"
                )
            setattr(self, name, value)

        self.mode = (mode or "AD").upper()
        self.display_calendar = self.display_calendar or (self.mode if mode else "BS")
        self.language = resolve("language", language, SHARED_DEFAULTS["language"])
        self.format = resolve("format", format, SHARED_DEFAULTS["format"])
        self.theme = (
            "admin"
            if admin_theme
            else resolve("theme", theme, SHARED_DEFAULTS["theme"])
        )
        self.show_today_button = resolve("show_today_button", show_today_button, True)
        self.show_clear_button = resolve("show_clear_button", show_clear_button, True)
        self.show_holidays = resolve("show_holidays", show_holidays, True)
        self.weekly_off = _normalize_disabled_days(self.weekly_off)
        self.include_time = include_time
        self.min_date = min_date
        self.max_date = max_date
        self.disabled_dates = disabled_dates or []
        self.disabled_days = _normalize_disabled_days(disabled_days)
        self.disable_past_dates = disable_past_dates
        self.disable_holidays = disable_holidays
        self.holiday_provider = holiday_provider
        self.disable_weekends = disable_weekends
        self.on_date_disabled = on_date_disabled
        self.show_tithi = show_tithi
        self.timezone_name = timezone_name or timezone.get_current_timezone_name()
        self.extra_options = kwargs

    def _today(self):
        return timezone.now().astimezone(ZoneInfo(self.timezone_name)).date()

    def _get_holiday_dates(self):
        """Resolve holiday dates from the provider for the widget options."""
        if not self.holiday_provider and not self.disable_holidays:
            return []

        provider = self.holiday_provider
        if provider is None and self.disable_holidays:
            provider = NepalPublicHolidays()

        if not isinstance(provider, HolidayProvider):
            return []

        try:
            today = npdatetime.NepaliDate.today()
            # Get holidays for a range of years around current
            holidays = []
            for year in range(today.year - 1, today.year + 3):
                holidays.extend(provider.get_holidays(year))
            return [h.date for h in holidays]
        except Exception:
            return []

    def _get_holiday_names(self):
        """Resolve holiday names for tooltip display."""
        if (
            not self.holiday_provider
            and not self.disable_holidays
            and not self.show_holidays
        ):
            return {}

        provider = self.holiday_provider
        if provider is None and (self.disable_holidays or self.show_holidays):
            provider = NepalPublicHolidays()

        if not isinstance(provider, HolidayProvider):
            return {}

        try:
            today = npdatetime.NepaliDate.today()
            names = {}
            for year in range(today.year - 1, today.year + 3):
                for h in provider.get_holidays(year):
                    label = h.name_np if self.language == "np" and h.name_np else h.name
                    if label:
                        names[h.date] = label
            return names
        except Exception:
            return {}

    def get_context(self, name, value, attrs):
        """Build the context for rendering the widget template."""
        context = super().get_context(name, value, attrs)

        if attrs is None:
            attrs = {}

        widget_attrs = context["widget"]["attrs"]
        widget_attrs["data-mode"] = self.mode
        widget_attrs["data-language"] = self.language
        widget_attrs["data-theme"] = self.theme
        widget_attrs["data-timezone"] = self.timezone_name
        if self.include_time:
            widget_attrs["data-include-time"] = "true"

        if not widget_attrs.get("class"):
            widget_attrs["class"] = "npd-input"
        else:
            if "npd-input" not in widget_attrs["class"]:
                widget_attrs["class"] += " npd-input"

        # Build picker options
        picker_options = {
            "mode": self.mode,
            "language": self.language,
            "theme": self.theme,
            "showTodayButton": self.show_today_button,
            "showClearButton": self.show_clear_button,
            "includeTime": self.include_time,
            "timezone": self.timezone_name,
        }
        if self.format:
            picker_options["format"] = self.format
        if not self.show_holidays:
            picker_options["showHolidays"] = False
        for option, (js_name, default) in PICKER_OPTIONS.items():
            value = getattr(self, option)
            if option == "closed_periods":
                value = [
                    {
                        "from": _date_text(start),
                        "to": _date_text(end),
                        "message": str(message),
                    }
                    for start, end, message in value
                ]
            if value != default:
                picker_options[js_name] = value
        theme_options = _project_theme()
        if theme_options:
            picker_options["themeOptions"] = theme_options
        calendar = npdatetime.calendar_changes()  # see calendar_data.py
        if npdatetime.confirmed_year() != npdatetime.CONFIRMED_YEAR:
            calendar = {**calendar, "confirmed": npdatetime.confirmed_year()}
        if calendar:
            picker_options["calendarData"] = calendar
        local_now = timezone.now().astimezone(ZoneInfo(self.timezone_name))
        picker_options["todayAD"] = local_now.strftime("%Y-%m-%d")
        if self.include_time:
            picker_options["defaultHour"] = local_now.hour
            picker_options["defaultMinute"] = local_now.minute

        if self.min_date:
            picker_options["minDate"] = _date_text(self.min_date)

        if self.max_date:
            picker_options["maxDate"] = _date_text(self.max_date)

        # Dynamic disabling options
        if self.disabled_dates:
            picker_options["disabledDates"] = [
                _date_text(date) for date in self.disabled_dates
            ]

        if self.disabled_days:
            picker_options["disabledDays"] = self.disabled_days

        if self.disable_past_dates:
            picker_options["disablePastDates"] = True

        if self.disable_weekends:
            picker_options["disableWeekends"] = True

        if self.disable_holidays:
            holiday_dates = self._get_holiday_dates()
            if holiday_dates:
                # Merge with any existing disabledDates
                existing = picker_options.get("disabledDates", [])
                merged = list(set(existing + holiday_dates))
                picker_options["disabledDates"] = sorted(merged)

        if self.show_holidays:
            holiday_names = self._get_holiday_names()
            if holiday_names:
                picker_options["holidayNames"] = holiday_names

        if self.on_date_disabled != "prevent":
            picker_options["onDateDisabled"] = self.on_date_disabled

        if self.show_tithi:
            picker_options["showTithi"] = True

        # Add any extra options
        picker_options.update(self.extra_options)

        context["widget"]["picker_options"] = json.dumps(picker_options)
        context["widget"]["include_time"] = self.include_time

        return context

    def format_value(self, value):
        """Present UTC database values in the user's configured timezone."""
        if not self.include_time or not isinstance(value, datetime):
            return super().format_value(value)
        if timezone.is_naive(value):
            value = timezone.make_aware(value, UTC)
        local_value = value.astimezone(ZoneInfo(self.timezone_name))
        if self.mode == "BS":
            try:
                from npdatetime import NepaliDate

                date = NepaliDate.from_gregorian(
                    local_value.year, local_value.month, local_value.day
                )
                date_value = f"{date.year:04d}-{date.month:02d}-{date.day:02d}"
            except Exception:
                return super().format_value(value)
        else:
            date_value = local_value.strftime("%Y-%m-%d")
        return f"{date_value} {local_value:%H:%M:%S}"

    def build_attrs(self, base_attrs, extra_attrs=None):
        """Build HTML attributes for the widget."""
        attrs = super().build_attrs(base_attrs, extra_attrs)

        attrs["data-mode"] = self.mode
        attrs["data-language"] = self.language
        attrs["data-theme"] = self.theme
        attrs["data-timezone"] = self.timezone_name
        if self.include_time:
            attrs["data-include-time"] = "true"

        attrs["autocomplete"] = "off"
        return attrs

    def validate_date(self, value):
        """Server-side validation for disabled date constraints.

        Call this from your form's ``clean()`` method to enforce the same
        constraints that the client-side picker enforces. Prevents bypass
        via manual input or direct HTTP POST.

        Args:
            value (str): Date string in YYYY-MM-DD format.

        Raises:
            ValidationError: If the date violates any disabled constraint.
        """
        if not value:
            return

        if not re.fullmatch(r"\d{4}-\d{1,2}-\d{1,2}", value):
            raise ValidationError(
                "Invalid date format. Use YYYY-MM-DD.", code="invalid_format"
            )
        date = _to_date(value, self.mode)
        if date is None:
            raise ValidationError(f"Invalid {self.mode} date.", code="invalid_date")

        # Limits are compared as days, so they may be written in either calendar.
        today = self._today()
        weekday = (date.weekday() + 1) % 7  # 0 = Sunday, as in picker.js

        def in_list(dates):
            return any(_to_date_near(item, self.mode, today) == date for item in dates)

        if in_list(self.disabled_dates):
            raise ValidationError(
                "Date %(date)s is not available for selection.",
                code="disabled_date",
                params={"date": value},
            )
        if weekday in self.disabled_days:
            raise ValidationError(
                "%(day_name)ss are not available for selection.",
                code="disabled_weekday",
                params={"day_name": DAY_NAMES[weekday]},
            )
        if self.disable_weekends and weekday in self.weekly_off:
            raise ValidationError(
                "%(day_name)ss are not available for selection.",
                code="disabled_weekend",
                params={"day_name": DAY_NAMES[weekday]},
            )
        if self.disable_past_dates and date < today:
            raise ValidationError(
                "Past dates are not available for selection.", code="past_date"
            )
        if self.disable_future_dates and date > today:
            raise ValidationError(
                "Future dates are not available for selection.", code="future_date"
            )
        for start, end, message in self.closed_periods:
            first = _to_date(start, self.mode) or dt.date.min
            last = _to_date(end, self.mode) or dt.date.max
            if first <= date <= last:
                raise ValidationError(message, code="closed_period")
        if self.disable_holidays and in_list(self._get_holiday_dates()):
            raise ValidationError(
                "Date %(date)s is a holiday and not available for selection.",
                code="holiday_date",
                params={"date": value},
            )
        if self.min_date and date < self._limit("min_date"):
            raise ValidationError(
                "Date must be on or after %(min_date)s.",
                code="min_date",
                params={"min_date": self.min_date},
            )
        if self.max_date and date > self._limit("max_date"):
            raise ValidationError(
                "Date must be on or before %(max_date)s.",
                code="max_date",
                params={"max_date": self.max_date},
            )

    def _limit(self, name):
        date = _to_date(getattr(self, name), self.mode)
        if date is None:
            raise ImproperlyConfigured(f"{name} is not a date: {getattr(self, name)!r}")
        return date


DAY_NAMES = (
    "Sunday",
    "Monday",
    "Tuesday",
    "Wednesday",
    "Thursday",
    "Friday",
    "Saturday",
)


class NepaliDateRangeWidget(forms.MultiWidget):
    """Two dates chosen in one picker, submitted as ``name_0`` and ``name_1``.

    ``kind="period"`` offers fiscal months, quarters and years instead of days.
    Takes the same options as NepaliDatePickerWidget.

    Example::

        widget = NepaliDateRangeWidget(mode="BS", disable_future_dates=True)
        widget = NepaliDateRangeWidget(kind="period")
    """

    template_name = "npdt/widgets/date_range.html"

    def __init__(self, attrs=None, mode="BS", kind="range", **kwargs):
        if kind not in ("range", "period"):
            raise ValueError(f"kind must be 'range' or 'period', not {kind!r}")
        kwargs.update(mode=mode, kind=kind)
        super().__init__(
            [NepaliDatePickerWidget(attrs=attrs, **kwargs) for _ in range(2)], attrs
        )

    def get_context(self, name, value, attrs):
        context = super().get_context(name, value, attrs)
        # one picker drives both inputs
        context["widget"]["subwidgets"][1]["is_range_end"] = True
        return context

    def decompress(self, value):
        """Split the value into start and end dates."""
        if value:
            if " to " in value:
                return value.split(" to ")
            return [value, ""]
        return [None, None]

    def value_from_datadict(self, data, files, name):
        """Combine the two date values into a single range string."""
        start, end = super().value_from_datadict(data, files, name)
        # Half a range is kept, so the field can say that it is incomplete.
        return f"{start or ''} to {end or ''}" if start or end else ""
