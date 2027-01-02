"""Tests for npdt widgets, forms, models, and holiday providers."""

import datetime
import json
import re
import tempfile
from html import unescape
from pathlib import Path
from unittest import mock, skipUnless

import npdatetime
from django import forms
from django.core.cache import cache
from django.core.exceptions import ImproperlyConfigured, ValidationError
from django.template import Context, Template
from django.test import SimpleTestCase, TestCase, override_settings
from npdatetime import NepaliDate

from npdt import calendar_data
from npdt.forms import NepaliDateField, NepaliDateRangeField, NepaliDateTimeField
from npdt.holidays import (
    CompositeHolidayProvider,
    HolidayDate,
    HolidayProvider,
    NepalPublicHolidays,
    StaticHolidayProvider,
)
from npdt.models import NepaliDateField as NepaliDateModelField
from npdt.models import NepaliDateWrapper
from npdt.widgets import (
    NepaliDatePickerWidget,
    NepaliDateRangeWidget,
    _normalize_disabled_days,
)


class NormalizeDisabledDaysTest(TestCase):
    """Test _normalize_disabled_days helper."""

    def test_list_of_ints(self):
        self.assertEqual(_normalize_disabled_days([0, 6]), [0, 6])

    def test_tuple(self):
        self.assertEqual(_normalize_disabled_days((0, 6)), [0, 6])

    def test_comma_separated_string(self):
        self.assertEqual(_normalize_disabled_days("0,6"), [0, 6])

    def test_range_string(self):
        self.assertEqual(_normalize_disabled_days("1-5"), [1, 2, 3, 4, 5])

    def test_mixed_string(self):
        self.assertEqual(_normalize_disabled_days("1-5,0"), [1, 2, 3, 4, 5, 0])

    def test_none(self):
        self.assertEqual(_normalize_disabled_days(None), [])

    def test_empty_string(self):
        self.assertEqual(_normalize_disabled_days(""), [])

    def test_empty_list(self):
        self.assertEqual(_normalize_disabled_days([]), [])

    def test_single_day_string(self):
        self.assertEqual(_normalize_disabled_days("6"), [6])

    def test_weekends_only(self):
        self.assertEqual(_normalize_disabled_days("0,6"), [0, 6])

    def test_monday_to_friday(self):
        self.assertEqual(_normalize_disabled_days("1-5"), [1, 2, 3, 4, 5])


class NepaliDatePickerWidgetTest(TestCase):
    """Test NepaliDatePickerWidget."""

    def test_basic_render(self):
        widget = NepaliDatePickerWidget()
        html = widget.render("test_date", None, attrs={})
        self.assertIn('name="test_date"', html)
        self.assertIn("npd-input", html)

    def test_mode_bs(self):
        widget = NepaliDatePickerWidget(mode="BS")
        html = widget.render("test_date", None, attrs={})
        self.assertIn('data-mode="BS"', html)

    def test_mode_ad(self):
        widget = NepaliDatePickerWidget(mode="AD")
        html = widget.render("test_date", None, attrs={})
        self.assertIn('data-mode="AD"', html)

    def test_language_np(self):
        widget = NepaliDatePickerWidget(language="np")
        html = widget.render("test_date", None, attrs={})
        self.assertIn('data-language="np"', html)

    def test_admin_theme(self):
        widget = NepaliDatePickerWidget(admin_theme=True)
        html = widget.render("test_date", None, attrs={})
        self.assertIn('data-theme="admin"', html)

    def test_disable_past_dates(self):
        widget = NepaliDatePickerWidget(disable_past_dates=True)
        html = widget.render("test_date", None, attrs={})
        self.assertIn("disablePastDates", html)

    def test_disable_weekends(self):
        widget = NepaliDatePickerWidget(disable_weekends=True)
        html = widget.render("test_date", None, attrs={})
        self.assertIn("disableWeekends", html)

    def test_disabled_days_list(self):
        widget = NepaliDatePickerWidget(disabled_days=[0, 6])
        context = widget.get_context("test_date", None, {})
        options = json.loads(context["widget"]["picker_options"])
        self.assertEqual(options["disabledDays"], [0, 6])

    def test_disabled_days_range_string(self):
        widget = NepaliDatePickerWidget(disabled_days="1-5")
        context = widget.get_context("test_date", None, {})
        options = json.loads(context["widget"]["picker_options"])
        self.assertEqual(options["disabledDays"], [1, 2, 3, 4, 5])

    def test_disabled_days_mixed_string(self):
        widget = NepaliDatePickerWidget(disabled_days="1-5,0")
        context = widget.get_context("test_date", None, {})
        options = json.loads(context["widget"]["picker_options"])
        self.assertEqual(options["disabledDays"], [1, 2, 3, 4, 5, 0])

    def test_disabled_dates(self):
        widget = NepaliDatePickerWidget(disabled_dates=["2082-01-01", "2082-09-03"])
        context = widget.get_context("test_date", None, {})
        options = json.loads(context["widget"]["picker_options"])
        self.assertIn("2082-01-01", options["disabledDates"])
        self.assertIn("2082-09-03", options["disabledDates"])

    def test_min_max_date(self):
        widget = NepaliDatePickerWidget(min_date="2082-01-01", max_date="2082-12-30")
        context = widget.get_context("test_date", None, {})
        options = json.loads(context["widget"]["picker_options"])
        self.assertEqual(options["minDate"], "2082-01-01")
        self.assertEqual(options["maxDate"], "2082-12-30")

    def test_media_css_js(self):
        widget = NepaliDatePickerWidget()
        self.assertIn("npdt/css/picker.css", str(widget.media))
        self.assertIn("npdt/js/picker.min.js", str(widget.media))

    def test_value_render(self):
        widget = NepaliDatePickerWidget()
        html = widget.render("test_date", "2082-01-15", attrs={})
        self.assertIn('value="2082-01-15"', html)

    def test_show_tithi(self):
        widget = NepaliDatePickerWidget(show_tithi=True)
        context = widget.get_context("test_date", None, {})
        options = json.loads(context["widget"]["picker_options"])
        self.assertTrue(options["showTithi"])

    def test_show_tithi_default(self):
        widget = NepaliDatePickerWidget()
        context = widget.get_context("test_date", None, {})
        options = json.loads(context["widget"]["picker_options"])
        self.assertNotIn("showTithi", options)


class NepaliDateRangeWidgetTest(TestCase):
    """Test NepaliDateRangeWidget."""

    def test_decompress_none(self):
        widget = NepaliDateRangeWidget()
        self.assertEqual(widget.decompress(None), [None, None])

    def test_decompress_range(self):
        widget = NepaliDateRangeWidget()
        self.assertEqual(
            widget.decompress("2082-01-01 to 2082-01-15"), ["2082-01-01", "2082-01-15"]
        )

    def test_decompress_single(self):
        widget = NepaliDateRangeWidget()
        self.assertEqual(widget.decompress("2082-01-01"), ["2082-01-01", ""])


class HolidayProviderTest(TestCase):
    """Test holiday provider system."""

    def test_nepal_public_holidays(self):
        provider = NepalPublicHolidays()
        holidays = provider.get_holidays(2082)
        self.assertTrue(len(holidays) > 0)
        # New Year should always be present
        dates = [h.date for h in holidays]
        self.assertIn("2082-01-01", dates)

    def test_nepal_public_holidays_by_month(self):
        provider = NepalPublicHolidays()
        holidays = provider.get_holidays(2082, month=1)
        for h in holidays:
            self.assertTrue(h.date.startswith("2082-01-"))

    def test_holiday_is_holiday(self):
        provider = NepalPublicHolidays()
        result = provider.is_holiday("2082-01-01")
        self.assertIsNotNone(result)
        self.assertEqual(result.name, "New Year")

    def test_holiday_not_holiday(self):
        provider = NepalPublicHolidays()
        result = provider.is_holiday("2082-02-10")
        self.assertIsNone(result)

    # AD dates of the published calendars. AD, because that is what cannot be argued about.
    PUBLISHED_FESTIVALS = {
        "Buddha Jayanti": (
            "2018-04-30",
            "2023-05-05",
            "2024-05-23",
            "2025-05-12",
            "2026-05-01",
        ),
        "Janai Purnima": ("2023-08-31", "2024-08-19", "2025-08-09", "2026-08-28"),
        "Gai Jatra": (
            "2022-08-12",
            "2023-08-31",
            "2024-08-20",
            "2025-08-10",
            "2026-08-29",
        ),
        "Krishna Janmashtami": (
            "2018-09-02",
            "2022-08-19",
            "2023-09-06",
            "2024-08-26",
            "2026-09-04",
        ),
        "Kushe Aushi (Father's Day)": (
            "2023-09-14",
            "2024-09-02",
            "2025-08-23",
            "2026-09-11",
        ),
        "Haritalika Teej": ("2023-09-18", "2024-09-06", "2025-08-26", "2026-09-14"),
        "Rishi Panchami": ("2023-09-19", "2024-09-08", "2025-08-28", "2026-09-15"),
        "Indra Jatra": ("2019-09-13", "2025-09-06"),
        "Dashain (Ghatasthapana)": (
            "2020-10-17",
            "2023-10-15",
            "2024-10-03",
            "2025-09-22",
            "2026-10-11",
        ),
        "Phulpati": ("2023-10-21", "2024-10-10", "2025-09-29", "2026-10-17"),
        "Maha Ashtami": (
            "2020-10-24",
            "2023-10-22",
            "2024-10-11",
            "2025-09-30",
            "2026-10-18",
        ),
        "Maha Nawami": (
            "2020-10-25",
            "2023-10-23",
            "2024-10-11",
            "2025-10-01",
            "2026-10-20",
        ),
        "Vijaya Dashami": (
            "2020-10-26",
            "2023-10-24",
            "2024-10-12",
            "2025-10-02",
            "2026-10-21",
        ),
        "Kojagrat Purnima": ("2023-10-28", "2024-10-16", "2025-10-06", "2026-10-25"),
        "Tihar (Laxmi Puja)": ("2023-11-12", "2024-10-31", "2025-10-20", "2026-11-08"),
        "Tihar (Mha Puja)": ("2023-11-14", "2024-11-02", "2025-10-22", "2026-11-10"),
        "Tihar (Bhai Tika)": (
            "2020-11-16",
            "2023-11-15",
            "2024-11-03",
            "2025-10-23",
            "2026-11-11",
        ),
        "Chhath": ("2023-11-19", "2024-11-07", "2025-10-27", "2026-11-15"),
        "Shree Panchami": ("2024-02-14", "2025-02-03", "2026-01-23", "2027-02-11"),
        "Shivaratri": ("2024-03-08", "2025-02-26", "2026-02-15", "2027-03-06"),
        "Fagu Purnima (Holi)": ("2024-03-24", "2025-03-13", "2026-03-02", "2027-03-21"),
        "Chaitra Dashain": ("2025-04-05", "2026-03-26"),
        "Ram Nawami": ("2019-04-13", "2025-04-06", "2026-03-27"),
    }

    def test_festivals_fall_on_the_published_days(self):
        provider = NepalPublicHolidays()
        fixed = {"New Year", "Constitution Day", "Maghe Sankranti", "Labour Day"}
        self.assertEqual(
            set(self.PUBLISHED_FESTIVALS) | fixed,
            {h.name for year in (2082, 2083) for h in provider.get_holidays(year)},
        )
        for name, published in self.PUBLISHED_FESTIVALS.items():
            for text in published:
                ad = datetime.date.fromisoformat(text)
                bs = NepaliDate.from_gregorian(ad.year, ad.month, ad.day)
                with self.subTest(name=name, ad=text):
                    holidays = [
                        (h.date, h.name)
                        for h in provider.get_holidays(bs.year, bs.month)
                    ]
                    self.assertIn(
                        (f"{bs.year}-{bs.month:02d}-{bs.day:02d}", name), holidays
                    )

    def test_each_holiday_comes_once_a_year_and_in_order(self):
        for year in range(2050, 2100):
            with self.subTest(year=year):
                holidays = NepalPublicHolidays().get_holidays(year)
                dates = [h.date for h in holidays]
                self.assertEqual(dates, sorted(dates))
                # Chaitra Dashain and Ram Nawami can move over New Year
                names = [
                    h.name
                    for h in holidays
                    if h.name not in ("Chaitra Dashain", "Ram Nawami")
                ]
                self.assertEqual(len(names), 25 if year >= 2072 else 24)
                self.assertEqual(len(set(names)), len(names))

    def test_no_holidays_outside_the_calendar(self):
        provider = NepalPublicHolidays()
        self.assertEqual(provider.get_holidays(1974), [])
        self.assertEqual(provider.get_holidays(2101), [])
        self.assertTrue(provider.get_holidays(1975))
        self.assertTrue(provider.get_holidays(2100))

    def test_static_provider(self):
        provider = StaticHolidayProvider(
            ["2082-01-01", "2082-06-20"], name="Test Holiday"
        )
        holidays = provider.get_holidays(2082)
        self.assertEqual(len(holidays), 2)
        self.assertEqual(holidays[0].name, "Test Holiday")

    def test_composite_provider(self):
        p1 = StaticHolidayProvider(["2082-01-01"], name="H1")
        p2 = StaticHolidayProvider(["2082-01-01", "2082-06-20"], name="H2")
        composite = CompositeHolidayProvider(p1, p2)
        holidays = composite.get_holidays(2082)
        # Dedup: 2082-01-01 should appear only once
        dates = [h.date for h in holidays]
        self.assertEqual(len(dates), len(set(dates)))

    def test_holiday_date_equality(self):
        h1 = HolidayDate("2082-01-01", "New Year")
        h2 = HolidayDate("2082-01-01", "Different Name")
        self.assertEqual(h1, h2)

    def test_holiday_date_hash(self):
        h1 = HolidayDate("2082-01-01", "New Year")
        h2 = HolidayDate("2082-01-01", "Different Name")
        self.assertEqual(hash(h1), hash(h2))


class NepaliDateFieldFormTest(TestCase):
    """Test NepaliDateField form field."""

    def test_valid_bs_date(self):
        field = NepaliDateField(mode="BS")
        cleaned = field.clean("2082-01-15")
        self.assertEqual(cleaned, "2082-01-15")

    def test_invalid_format(self):
        field = NepaliDateField(mode="BS")
        from django.core.exceptions import ValidationError

        with self.assertRaises(ValidationError):
            field.clean("not-a-date")

    def test_widget_kwargs(self):
        field = NepaliDateField(
            widget_kwargs={
                "disable_past_dates": True,
                "admin_theme": True,
            }
        )
        self.assertIsInstance(field.widget, NepaliDatePickerWidget)

    def test_empty_required(self):
        field = NepaliDateField(required=True)
        from django.core.exceptions import ValidationError

        with self.assertRaises(ValidationError):
            field.clean("")

    def test_empty_optional(self):
        field = NepaliDateField(required=False)
        cleaned = field.clean("")
        self.assertEqual(cleaned, "")


class NepaliDateModelFieldTest(TestCase):
    """Test NepaliDateField model field."""

    def test_widget_kwargs_deconstruct(self):
        field = NepaliDateModelField(widget_kwargs={"disable_past_dates": True})
        name, path, args, kwargs = field.deconstruct()
        self.assertIn("widget_kwargs", kwargs)
        self.assertEqual(kwargs["widget_kwargs"], {"disable_past_dates": True})

    def test_default_deconstruct(self):
        field = NepaliDateModelField()
        name, path, args, kwargs = field.deconstruct()
        self.assertNotIn("widget_kwargs", kwargs)


class ValidateDateTest(TestCase):
    """Test NepaliDatePickerWidget.validate_date server-side validation."""

    def test_valid_date_passes(self):
        widget = NepaliDatePickerWidget(disable_weekends=True)
        # Should not raise — a weekday is fine
        widget.validate_date("2082-01-16")  # Tuesday, 29 April 2025

    def test_disabled_date_rejected(self):
        widget = NepaliDatePickerWidget(disabled_dates=["2082-01-15"])
        from django.core.exceptions import ValidationError

        with self.assertRaises(ValidationError) as ctx:
            widget.validate_date("2082-01-15")
        self.assertEqual(ctx.exception.code, "disabled_date")

    def test_disabled_weekday_rejected(self):
        widget = NepaliDatePickerWidget(disabled_days=[0, 6])
        # Find a known Sunday — 2025-01-05 is a Sunday
        from django.core.exceptions import ValidationError

        widget_ad = NepaliDatePickerWidget(mode="AD", disabled_days=[0])
        with self.assertRaises(ValidationError) as ctx:
            widget_ad.validate_date("2025-01-05")
        self.assertEqual(ctx.exception.code, "disabled_weekday")

    def test_weekend_bs_rejected(self):
        widget = NepaliDatePickerWidget(mode="BS", disable_weekends=True)
        from django.core.exceptions import ValidationError

        # 2082-01-06 is a Saturday in BS
        with self.assertRaises(ValidationError) as ctx:
            widget.validate_date("2082-01-06")
        self.assertEqual(ctx.exception.code, "disabled_weekend")

    def test_weekend_ad_rejected(self):
        widget = NepaliDatePickerWidget(mode="AD", disable_weekends=True)
        from django.core.exceptions import ValidationError

        # 2025-01-05 is a Sunday
        with self.assertRaises(ValidationError) as ctx:
            widget.validate_date("2025-01-05")
        self.assertEqual(ctx.exception.code, "disabled_weekend")

    def test_past_date_rejected(self):
        widget = NepaliDatePickerWidget(mode="AD", disable_past_dates=True)
        from django.core.exceptions import ValidationError

        with self.assertRaises(ValidationError) as ctx:
            widget.validate_date("2020-01-01")
        self.assertEqual(ctx.exception.code, "past_date")

    def test_min_date_rejected(self):
        widget = NepaliDatePickerWidget(min_date="2082-06-01")
        from django.core.exceptions import ValidationError

        with self.assertRaises(ValidationError) as ctx:
            widget.validate_date("2082-05-15")
        self.assertEqual(ctx.exception.code, "min_date")

    def test_max_date_rejected(self):
        widget = NepaliDatePickerWidget(max_date="2082-06-01")
        from django.core.exceptions import ValidationError

        with self.assertRaises(ValidationError) as ctx:
            widget.validate_date("2082-06-15")
        self.assertEqual(ctx.exception.code, "max_date")

    def test_holiday_rejected(self):
        widget = NepaliDatePickerWidget(disable_holidays=True)
        from django.core.exceptions import ValidationError

        # New Year is always a holiday: 2082-01-01
        with self.assertRaises(ValidationError) as ctx:
            widget.validate_date("2082-01-01")
        self.assertEqual(ctx.exception.code, "holiday_date")

    def test_empty_value_passes(self):
        widget = NepaliDatePickerWidget(disable_weekends=True)
        # Should not raise for empty
        widget.validate_date("")
        widget.validate_date(None)


def picker_config(html):
    """The options in the first data-npdate-config of a rendered widget."""
    return json.loads(unescape(re.search(r'data-npdate-config="([^"]*)"', html)[1]))


class PickerDefaultsTest(SimpleTestCase):
    """What a widget with no options sends to picker.js."""

    def test_value_is_ad_and_bs_is_shown_first(self):
        html = NepaliDatePickerWidget().render("due", "")
        self.assertIn('data-mode="AD"', html)
        self.assertIn('data-language="en"', html)
        self.assertEqual(picker_config(html)["displayCalendar"], "BS")

    def test_given_mode_is_shown_first(self):
        self.assertEqual(
            picker_config(NepaliDatePickerWidget(mode="AD").render("due", ""))[
                "displayCalendar"
            ],
            "AD",
        )

    def test_only_differences_from_the_defaults_are_sent(self):
        config = picker_config(
            NepaliDatePickerWidget(density="compact", weekly_off=[6]).render("due", "")
        )
        self.assertEqual(config["density"], "compact")
        self.assertEqual(config["weeklyOff"], [6])
        for name in ("calendars", "digits", "format", "closedPeriods"):
            self.assertNotIn(name, config)

    def test_script_is_a_module(self):
        class DueForm(forms.Form):
            due = forms.DateField(widget=NepaliDatePickerWidget())
            paid = forms.DateField(widget=NepaliDatePickerWidget())

        tags = re.findall(r"<script [^>]*></script>", str(DueForm().media))
        self.assertEqual(len(tags), 1)
        self.assertInHTML(
            '<script type="module" src="/static/npdt/js/picker.min.js"></script>',
            tags[0],
        )

    def test_date_objects_name_their_calendar(self):
        widget = NepaliDatePickerWidget(
            mode="BS",
            min_date=datetime.date(2026, 4, 14),
            max_date=NepaliDate(2083, 12, 30),
        )
        config = picker_config(widget.render("due", ""))
        self.assertEqual(
            (config["minDate"], config["maxDate"]), ("AD:2026-04-14", "BS:2083-12-30")
        )

    def test_bad_option_value(self):
        with self.assertRaises(ValueError):
            NepaliDatePickerWidget(calendars="both-of-them")

    @override_settings(
        NPDT_DEFAULTS={"language": "en", "calendars": "bs", "weekly_off": [6]},
        NPDT_THEME={"brand_color": "#8a1f3c", "corners": "square"},
    )
    def test_project_settings(self):
        config = picker_config(NepaliDatePickerWidget().render("due", ""))
        self.assertEqual(
            (config["language"], config["calendars"], config["weeklyOff"]),
            ("en", "bs", [6]),
        )
        self.assertEqual(
            config["themeOptions"], {"brandColor": "#8a1f3c", "corners": "square"}
        )
        self.assertEqual(NepaliDatePickerWidget(language="np").language, "np")

    def test_unknown_project_setting(self):
        with (
            override_settings(NPDT_DEFAULTS={"langauge": "en"}),
            self.assertRaises(ImproperlyConfigured),
        ):
            NepaliDatePickerWidget()
        with (
            override_settings(NPDT_THEME={"brand": "#fff"}),
            self.assertRaises(ImproperlyConfigured),
        ):
            NepaliDatePickerWidget().render("due", "")


class HeaderOrderTest(SimpleTestCase):
    def test_month_first_reaches_the_picker(self):
        widget = NepaliDatePickerWidget(header_order="month-year")
        options = json.loads(
            widget.get_context("date", None, {})["widget"]["picker_options"]
        )
        self.assertEqual(options["headerOrder"], "month-year")

    def test_other_orders_are_refused(self):
        with self.assertRaises(ValueError):
            NepaliDatePickerWidget(header_order="day-month")


class LimitsInEitherCalendarTest(SimpleTestCase):
    """Limits are days, so they hold whichever calendar they are written in."""

    def refused(self, widget, value, code):
        with self.assertRaises(ValidationError) as ctx:
            widget.validate_date(value)
        self.assertEqual(ctx.exception.code, code)

    def test_bs_limit_on_an_ad_field(self):
        widget = NepaliDatePickerWidget(
            mode="AD", min_date="2083-01-01"
        )  # 14 April 2026
        self.refused(widget, "2026-04-13", "min_date")
        widget.validate_date("2026-04-14")

    def test_ad_holiday_list_on_a_bs_field(self):
        day = datetime.date.today()
        bs = NepaliDate.from_gregorian(day.year, day.month, day.day).format("%Y-%m-%d")
        self.refused(
            NepaliDatePickerWidget(mode="BS", disabled_dates=[day.isoformat()]),
            bs,
            "disabled_date",
        )

    def test_weekly_off_is_the_same_in_both_calendars(self):
        for mode, saturday, sunday in (
            ("BS", "2083-01-05", "2083-01-06"),
            ("AD", "2026-04-18", "2026-04-19"),
        ):
            both = NepaliDatePickerWidget(mode=mode, disable_weekends=True)
            self.refused(both, saturday, "disabled_weekend")
            self.refused(both, sunday, "disabled_weekend")
            one = NepaliDatePickerWidget(
                mode=mode, disable_weekends=True, weekly_off=[6]
            )
            self.refused(one, saturday, "disabled_weekend")
            one.validate_date(sunday)

    def test_closed_period_and_future(self):
        widget = NepaliDatePickerWidget(
            mode="BS", closed_periods=[(None, "2082-12-30", "Books are closed")]
        )
        self.refused(widget, "2082-12-30", "closed_period")
        widget.validate_date("2083-01-01")
        self.refused(
            NepaliDatePickerWidget(mode="BS", disable_future_dates=True),
            "2099-01-01",
            "future_date",
        )

    def test_dates_that_do_not_exist(self):
        self.refused(NepaliDatePickerWidget(mode="BS"), "2083-08-30", "invalid_date")
        self.refused(
            NepaliDatePickerWidget(mode="BS"), "? 2083-08-30", "invalid_format"
        )


class FixedHolidaysTest(SimpleTestCase):
    def test_dates(self):
        names = {h.name: h.date for h in NepalPublicHolidays().get_holidays(2083)}
        self.assertEqual(names["New Year"], "2083-01-01")
        self.assertEqual(names["Constitution Day"], "2083-06-03")
        self.assertEqual(names["Maghe Sankranti"], "2083-10-01")

    def test_labour_day_is_1_may_every_year(self):
        for year in range(2080, 2090):
            (labour_day,) = [
                h
                for h in NepalPublicHolidays().get_holidays(year)
                if h.name == "Labour Day"
            ]
            self.assertEqual(
                NepaliDate(*map(int, labour_day.date.split("-"))).to_gregorian()[1:],
                (5, 1),
            )


class RangePickerTest(SimpleTestCase):
    def test_one_picker_drives_two_inputs(self):
        html = NepaliDateRangeWidget(mode="BS").render(
            "period", "2083-01-01 to 2083-01-31"
        )
        self.assertIn('name="period_0"', html)
        self.assertIn('name="period_1"', html)
        self.assertEqual(html.count("data-npdate-config"), 1)
        self.assertEqual(html.count("data-npdate-end"), 1)
        self.assertEqual(picker_config(html)["kind"], "range")
        self.assertEqual(
            picker_config(NepaliDateRangeWidget(kind="period").render("p", ""))["kind"],
            "period",
        )

    def test_half_a_range_is_an_error(self):
        field = NepaliDateRangeField(mode="BS", required=False)
        value = field.widget.value_from_datadict(
            {"p_0": "2083-01-01", "p_1": ""}, {}, "p"
        )
        with self.assertRaises(ValidationError):
            field.clean(value)
        self.assertEqual(
            field.widget.value_from_datadict({"p_0": "", "p_1": ""}, {}, "p"), ""
        )

    def test_limits_apply_to_both_ends(self):
        field = NepaliDateRangeField(
            mode="BS", widget_kwargs={"max_date": "2083-01-31"}
        )
        self.assertEqual(
            field.clean("2083-01-01 to 2083-01-31"), "2083-01-01 to 2083-01-31"
        )
        for value in ("2083-01-01 to 2083-02-01", "2083-08-30 to 2083-09-01"):
            with self.assertRaises(ValidationError):
                field.clean(value)


class FieldCalendarTest(SimpleTestCase):
    def test_model_field_without_a_mode_keeps_ad_values(self):
        field = NepaliDateModelField()
        self.assertEqual(field.mode, "AD")
        self.assertEqual(field.deconstruct()[3], {"mode": "AD"})
        self.assertEqual(field.formfield().widget.mode, "AD")
        self.assertEqual(field.formfield().widget.display_calendar, "BS")

    def test_form_field_follows_the_calendar_of_its_widget(self):
        self.assertEqual(
            NepaliDateField(widget=NepaliDatePickerWidget(mode="BS")).clean(
                "2083-09-16"
            ),
            "2083-09-16",
        )


class TemplateTagTest(SimpleTestCase):
    def test_options_cannot_break_out_of_the_page(self):
        html = Template(
            "{% load nepali_date %}{% nepali_date_picker 'due' value='2083-09-16' disable_weekends=True note=bad %}"
        ).render(Context({"bad": "</script><script>alert(1)</script>"}))
        self.assertNotIn("<script", html)
        self.assertIn('id="id_due"', html)
        self.assertTrue(picker_config(html)["disableWeekends"])


class CalendarDataTest(SimpleTestCase):
    """Years from NPDT_CALENDAR are used on the server and handed to the browser."""

    USUAL = [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30]
    CORRECTED = [31, 31, 32, 31, 31, 31, 30, 29, 29, 30, 30, 30]
    YEARS = {"2083": CORRECTED}

    def setUp(self):
        self.addCleanup(self._reset)
        self._reset()

    def _reset(self):
        cache.clear()
        npdatetime.reset_calendar()
        calendar_data._used = None
        calendar_data._next_check = 0

    def _sync(self, source):
        calendar_data._next_check = 0
        with override_settings(NPDT_CALENDAR=source):
            calendar_data.sync()
        return npdatetime.calendar_changes()

    def _options(self):
        context = NepaliDatePickerWidget(mode="BS").get_context("d", None, {})
        return json.loads(context["widget"]["picker_options"])

    def test_every_kind_of_source(self):
        with tempfile.TemporaryDirectory() as folder:
            path = Path(folder) / "calendar.json"
            path.write_text(json.dumps({"years": self.YEARS}))
            for source in (
                self.YEARS,
                json.dumps(self.YEARS),
                path,
                str(path),
                lambda: self.YEARS,
            ):
                self._reset()
                self.assertEqual(self._sync(source), {2083: self.CORRECTED}, source)

    def test_browser_and_server_use_the_same_years(self):
        self.assertNotIn("calendarData", self._options())
        field = NepaliDateField(mode="BS")
        field.clean("2083-09-30")
        self._sync(self.YEARS)
        self.assertEqual(self._options()["calendarData"], self.YEARS)
        self.assertEqual(NepaliDate(2083, 10, 1).to_gregorian(), (2027, 1, 14))
        with self.assertRaises(ValidationError):
            field.clean("2083-09-30")
        self.assertEqual(self._sync(None), {})
        field.clean("2083-09-30")

    def test_the_last_final_year_reaches_the_browser(self):
        later = npdatetime.CONFIRMED_YEAR + 1
        date = NepaliDateWrapper(f"{later}-01-01")
        self.assertIs(date.is_confirmed, False)
        self._sync({"confirmed": later})
        self.assertIs(date.is_confirmed, True)
        self.assertEqual(self._options()["calendarData"], {"confirmed": later})
        self._sync({"confirmed": later, **self.YEARS})
        self.assertEqual(
            self._options()["calendarData"], {"confirmed": later, **self.YEARS}
        )
        self._sync(None)
        self.assertNotIn("calendarData", self._options())
        self.assertNotIn("warnUnconfirmed", self._options())
        context = NepaliDatePickerWidget(warn_unconfirmed=True).get_context(
            "d", None, {}
        )
        self.assertIs(
            json.loads(context["widget"]["picker_options"])["warnUnconfirmed"], True
        )

    def test_data_that_cannot_be_right_changes_nothing(self):
        self._sync(self.YEARS)
        longer = [32, *self.USUAL[1:]]
        for bad in (
            {"2083": longer},
            {"2083": [31]},
            "{",
            "no.such.function",
            "/no/such/file.json",
        ):
            with self.assertLogs("npdt.calendar_data", "ERROR"):
                self.assertEqual(self._sync(bad), {2083: self.CORRECTED})

    def test_check_uses_nothing(self):
        self.assertEqual(
            calendar_data.check(json.dumps(self.YEARS)), {2083: self.CORRECTED}
        )
        self.assertEqual(calendar_data.check(""), {})
        for bad in ('{"2083": [31]}', "{"):
            with self.assertRaises(ValueError):
                calendar_data.check(bad)
        self.assertEqual(npdatetime.calendar_changes(), {})

    def test_address_is_asked_once_and_the_last_copy_survives(self):
        url = "https://bank.example/calendar"
        with mock.patch.object(calendar_data, "urlopen") as urlopen:
            answer = urlopen.return_value.__enter__.return_value.read
            answer.return_value = json.dumps(self.YEARS).encode()
            for _ in range(2):
                self.assertEqual(self._sync(url), {2083: self.CORRECTED})
            self.assertEqual(urlopen.call_count, 1)
            answer.return_value = b"<html>down</html>"
            with override_settings(NPDT_CALENDAR_TTL=0):
                with self.assertLogs("npdt.calendar_data", "ERROR"):
                    self.assertEqual(self._sync(url), {2083: self.CORRECTED})
                self._sync(url)  # left alone for a while
            self.assertEqual(urlopen.call_count, 2)


class EmptyFieldOptionsTest(SimpleTestCase):
    def test_placeholder_and_today_can_be_turned_off(self):
        def options(**kwargs):
            context = NepaliDatePickerWidget(**kwargs).get_context("d", None, {})
            return json.loads(context["widget"]["picker_options"])

        self.assertNotIn("showInputToday", options())
        self.assertIs(options(show_input_today=False)["showInputToday"], False)
        with override_settings(NPDT_DEFAULTS={"show_placeholder": False}):
            self.assertIs(options()["showPlaceholder"], False)
