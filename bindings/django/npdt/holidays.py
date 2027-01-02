"""Holiday provider system for Nepali date picker.

Provides an extensible framework for defining which dates should be
treated as holidays in the date picker widget. Includes built-in
Nepal public holiday support and a base class for custom providers.
"""

from abc import ABC, abstractmethod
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


@lru_cache(maxsize=32)
def _holidays(year):
    """Date and names of each holiday. Kept, as a page with many fields asks for the same years."""
    from npdatetime import festivals

    return [(x["bs"], x["name"], x["name_np"]) for x in festivals(year) if x["holiday"]]


class NepalPublicHolidays(HolidayProvider):
    """Nepal's public holidays: fixed dates plus the festivals of the lunar calendar.

    They come from ``npdatetime.festivals()``, which calculates them from the sun
    and the moon. The government's calendar committee has the last word and may
    choose the neighbouring day. The years 2075-2083 were compared with published
    calendars; treat later years as a forecast until they are announced. To add
    or correct a day, join this with a provider of your own in a
    ``CompositeHolidayProvider``.
    """

    # The BS years the calendar has data for.
    YEARS = range(1975, 2101)

    def get_holidays(self, year, month=None):
        """Return Nepal's public holidays for a BS year.

        Args:
            year (int): BS year.
            month (int, optional): BS month (1-12).

        Returns:
            list[HolidayDate]: List of holidays, in date order.
        """
        if year not in self.YEARS:
            return []
        return [
            HolidayDate("{}-{:02d}-{:02d}".format(*bs), name, name_np)
            for bs, name, name_np in _holidays(year)
            if month in (None, bs[1])
        ]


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
