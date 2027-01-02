"""Holiday provider system for Nepali date picker.

Provides an extensible framework for defining which dates should be
treated as holidays in the date picker widget. Includes built-in
Nepal public holiday support and a base class for custom providers.
"""

from abc import ABC, abstractmethod
from datetime import date, datetime, time, timedelta
from functools import lru_cache


class HolidayProvider(ABC):
    """Base class for holiday providers.

    Subclass this to define custom holiday logic for your organization.
    The provider is called by the widget to determine which dates are
    holidays and should be disabled/highlighted in the picker.

    Example::

        class MyCompanyHolidays(HolidayProvider):
            def get_holidays(self, year, month=None):
                return [
                    HolidayDate('2082-01-01', 'Company Foundation Day'),
                    HolidayDate('2082-06-15', 'Annual Retreat'),
                ]
    """

    @abstractmethod
    def get_holidays(self, year, month=None):
        """Return holidays for the given year, optionally filtered by month.

        Args:
            year (int): The year to get holidays for.
            month (int, optional): If provided, only return holidays
                for this month (1-12).

        Returns:
            list[HolidayDate]: List of holidays for the requested period.
        """
        raise NotImplementedError

    def is_holiday(self, date_str):
        """Check if a specific date is a holiday.

        Default implementation iterates get_holidays(). Override for
        better performance if your provider has many holidays.

        Args:
            date_str (str): Date in YYYY-MM-DD format.

        Returns:
            HolidayDate or None: The holiday if found, else None.
        """
        try:
            parts = date_str.split("-")
            year = int(parts[0])
            month = int(parts[1]) if len(parts) > 1 else None
        except (ValueError, IndexError):
            return None

        for holiday in self.get_holidays(year, month):
            if holiday.date == date_str:
                return holiday
        return None


class HolidayDate:
    """A single holiday entry.

    Attributes:
        date (str): Date in YYYY-MM-DD format.
        name (str): Human-readable name of the holiday.
        name_np (str): Nepali name of the holiday (optional).
        type (str): Holiday type: 'public', 'bank', 'optional'.
    """

    __slots__ = ("date", "name", "name_np", "type")

    def __init__(self, date, name="", name_np="", type="public"):
        self.date = date
        self.name = name
        self.name_np = name_np
        self.type = type

    def __repr__(self):
        return f"HolidayDate({self.date!r}, {self.name!r})"

    def __eq__(self, other):
        if isinstance(other, HolidayDate):
            return self.date == other.date
        return NotImplemented

    def __hash__(self):
        return hash(self.date)


class NepalPublicHolidays(HolidayProvider):
    """Nepal's public holidays: fixed dates plus the festivals of the lunar calendar.

    A festival belongs to a lunar month, not to a BS month, so it moves by up to
    a month from year to year. Its lunar month is the one, from new moon to new
    moon, that holds the morning of the 1st of a given BS month; that rule also
    passes over leap months. The festival is the day on which its tithi prevails
    at a set hour.

    The government's calendar committee has the last word, and when a tithi
    changes close to that hour it may choose the neighbouring day. The years
    2075-2083 were compared with published calendars and the days that differ are
    in ``PUBLISHED``. Treat later years as a forecast until they are announced.
    """

    # The BS years the calendar has data for.
    YEARS = range(1975, 2101)

    # Fixed solar BS-date holidays (month, day) -> (name_en, name_np)
    FIXED_HOLIDAYS = {
        (1, 1): ("New Year", "नयाँ वर्ष"),
        (6, 3): ("Constitution Day", "संविधान दिवस"),
        (10, 1): ("Maghe Sankranti", "माघे सक्रान्ति"),
    }

    # Holidays fixed in the Gregorian calendar; their BS date moves by a day.
    FIXED_AD_HOLIDAYS = {
        (5, 1): ("Labour Day", "श्रम दिवस"),
    }

    # (BS month that begins in the lunar month, tithi, hour, name, Nepali name).
    # Tithi 1-15 are Shukla 1 to Purnima, 16-30 are Krishna 1 to Aunsi. Hour 6 is
    # sunrise and 24 the midnight that ends the day. Month 13 is the next Baisakh.
    FESTIVALS = (
        (2, 15, 6, "Buddha Jayanti", "बुद्ध जयन्ती"),
        (5, 15, 6, "Janai Purnima", "जनै पूर्णिमा"),
        (5, 16, 8, "Gai Jatra", "गाई जात्रा"),
        (5, 23, 18, "Krishna Janmashtami", "कृष्ण जन्माष्टमी"),
        (5, 30, 6, "Kushe Aushi (Father's Day)", "कुशे औंशी (बुबाको मुख हेर्ने दिन)"),
        (6, 3, 4, "Haritalika Teej", "हरितालिका तीज"),
        (6, 5, 14, "Rishi Panchami", "ऋषि पञ्चमी"),
        (6, 14, 6, "Indra Jatra", "इन्द्र जात्रा"),
        (7, 1, 6, "Dashain (Ghatasthapana)", "दशैं (घटस्थापना)"),
        (7, 7, 7, "Phulpati", "फूलपाती"),
        (7, 8, 6, "Maha Ashtami", "महाष्टमी"),
        (7, 9, 6, "Maha Nawami", "महानवमी"),
        (7, 10, 11, "Vijaya Dashami", "विजया दशमी"),
        (7, 15, 22, "Kojagrat Purnima", "कोजाग्रत पूर्णिमा"),
        (7, 30, 18, "Tihar (Laxmi Puja)", "तिहार (लक्ष्मी पूजा)"),
        (8, 1, 12, "Tihar (Mha Puja)", "तिहार (म्ह पूजा)"),
        (8, 2, 9, "Tihar (Bhai Tika)", "तिहार (भाई टीका)"),
        (8, 6, 7, "Chhath", "छठ"),
        (11, 5, 6, "Shree Panchami", "श्रीपञ्चमी (सरस्वती पूजा)"),
        (11, 29, 24, "Shivaratri", "शिवरात्रि"),
        (12, 15, 18, "Fagu Purnima (Holi)", "फागु पूर्णिमा (होली)"),
        (13, 8, 6, "Chaitra Dashain", "चैत्र दशैं"),
        (13, 9, 6, "Ram Nawami", "राम नवमी"),
    )

    # (BS year, name) -> AD date, where the published day is not the calculated one.
    PUBLISHED = {
        (2075, "Krishna Janmashtami"): date(2018, 9, 2),
        (2075, "Ram Nawami"): date(2019, 4, 13),
        (2076, "Indra Jatra"): date(2019, 9, 13),
        (2077, "Vijaya Dashami"): date(2020, 10, 26),
        (2081, "Maha Nawami"): date(2024, 10, 11),
        (2083, "Maha Ashtami"): date(2026, 10, 18),
    }

    def get_holidays(self, year, month=None):
        """Return Nepal's public holidays for a BS year.

        Args:
            year (int): BS year.
            month (int, optional): BS month (1-12).

        Returns:
            list[HolidayDate]: List of holidays, in date order.
        """
        months = [month] if month is not None else range(1, 13)
        return [HolidayDate(*entry) for m in months for entry in self._month(year, m)]

    @classmethod
    @lru_cache(maxsize=256)
    def _month(cls, year, month):
        """(date, name, Nepali name, type) of every holiday in one BS month."""
        from npdatetime import NepaliDate

        if year not in cls.YEARS or not 1 <= month <= 12:
            return ()

        # Chaitra's festivals can fall in the first weeks of the next BS year.
        festivals = {}
        for festival_day, *names in cls._festivals(year - 1) + cls._festivals(year):
            festivals.setdefault(festival_day, []).append(names)

        holidays = []
        day = NepaliDate(year, month, 1)
        while day.month == month:
            ad = date(*day.to_gregorian())
            names = [
                cls.FIXED_HOLIDAYS.get((month, day.day)),
                cls.FIXED_AD_HOLIDAYS.get((ad.month, ad.day)),
                *festivals.get(ad, ()),
            ]
            date_str = f"{year}-{month:02d}-{day.day:02d}"
            holidays.extend((date_str, *name, "public") for name in names if name)
            day = day.add_days(1)
        return tuple(holidays)

    @classmethod
    @lru_cache(maxsize=64)
    def _festivals(cls, year):
        """(AD date, name, Nepali name) of the festivals of one BS year."""
        from npdatetime import NepaliDate

        if year not in cls.YEARS:
            return ()

        festivals = []
        for month, tithi, hour, name_en, name_np in cls.FESTIVALS:
            day = cls.PUBLISHED.get((year, name_en))
            if day is None:
                first = (
                    NepaliDate(year, month, 1)
                    if month < 13
                    else NepaliDate(year + 1, 1, 1)
                )
                day = cls._day_at(*cls._tithi_span(first, tithi), hour)
            festivals.append((day, name_en, name_np))
        return tuple(festivals)

    @staticmethod
    def _tithi_span(first, tithi):
        """Start and end of a tithi in the lunar month of the morning of ``first``."""

        def details(day):
            found = day.tithi_details()
            return (
                found["index"],
                datetime.fromisoformat(found["start_time"]),
                datetime.fromisoformat(found["end_time"]),
            )

        index, _, end = details(first)  # at sunrise
        if end <= datetime(*first.to_gregorian(), 8):
            index = index % 30 + 1  # the next one began that morning

        # Thirty tithis take about 29.53 days, so this lands within a day or two.
        ahead = round((tithi - index) * 29.53 / 30)
        day = first.add_days(ahead - 4)
        previous_end = None
        for _ in range(9):
            index, start, end = details(day)
            if index == tithi:
                return start, end
            if index == tithi % 30 + 1 and previous_end:
                # The tithi began and ended between two readings.
                return previous_end, start
            previous_end = end
            day = day.add_days(1)
        raise ValueError(f"tithi {tithi} not found")

    @staticmethod
    def _day_at(start, end, hour):
        """The first day on which the tithi prevails at ``hour``."""
        midnight = datetime.combine(start.date(), time())
        for ahead in (-1, 0, 1):
            moment = midnight + timedelta(days=ahead, hours=hour)
            if start <= moment < end:
                return (midnight + timedelta(days=ahead)).date()
        # A short tithi can miss that hour on both days: take the day it begins.
        return start.date()


class CompositeHolidayProvider(HolidayProvider):
    """Combine multiple holiday providers.

    Useful when you want to merge Nepal public holidays with
    company-specific holidays.

    Example::

        provider = CompositeHolidayProvider(
            NepalPublicHolidays(),
            MyCompanyHolidays(),
        )
    """

    def __init__(self, *providers):
        self.providers = providers

    def get_holidays(self, year, month=None):
        seen = set()
        result = []
        for provider in self.providers:
            for holiday in provider.get_holidays(year, month):
                if holiday.date not in seen:
                    seen.add(holiday.date)
                    result.append(holiday)
        return result

    def is_holiday(self, date_str):
        for provider in self.providers:
            h = provider.is_holiday(date_str)
            if h:
                return h
        return None


class StaticHolidayProvider(HolidayProvider):
    """A simple provider backed by a list of date strings.

    Useful for quick one-off configurations without writing a full class.

    Example::

        provider = StaticHolidayProvider([
            '2082-01-01',
            '2082-09-03',
        ])
    """

    def __init__(self, dates, name=""):
        """
        Args:
            dates (list[str]): List of date strings in YYYY-MM-DD format.
            name (str): Optional name for all holidays in this set.
        """
        self.dates = dates
        self._name = name

    def get_holidays(self, year, month=None):
        result = []
        for d in self.dates:
            parts = d.split("-")
            y = int(parts[0])
            m = int(parts[1])
            if y == year and (month is None or m == month):
                result.append(HolidayDate(d, self._name))
        return result

    def is_holiday(self, date_str):
        if date_str in self.dates:
            return HolidayDate(date_str, self._name)
        return None
