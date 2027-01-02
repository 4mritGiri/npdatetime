"""Test cases for npdatetime Python bindings"""


def test_create_date():
    from npdatetime import NepaliDate

    date = NepaliDate(2077, 5, 19)
    assert date.year == 2077
    assert date.month == 5
    assert date.day == 19


def test_to_gregorian():
    from npdatetime import NepaliDate

    date = NepaliDate(2077, 5, 19)
    year, month, day = date.to_gregorian()
    assert year == 2020
    assert month == 9
    assert day == 4


def test_from_gregorian():
    from npdatetime import NepaliDate

    date = NepaliDate.from_gregorian(2020, 9, 4)
    assert date.year == 2077
    assert date.month == 5
    assert date.day == 19


def test_format():
    from npdatetime import NepaliDate

    date = NepaliDate(2077, 5, 19)
    assert date.format("%Y-%m-%d") == "2077-05-19"
    assert "Bhadra" in date.format("%B")


def test_add_days():
    from npdatetime import NepaliDate

    date = NepaliDate(2077, 5, 19)
    future = date.add_days(10)
    assert future.day == 29


def test_comparison():
    from npdatetime import NepaliDate

    date1 = NepaliDate(2077, 5, 19)
    date2 = NepaliDate(2077, 5, 20)
    assert date1 < date2
    assert date2 > date1
    assert date1 == NepaliDate(2077, 5, 19)


def test_today_conversion():
    from datetime import date

    from npdatetime import NepaliDate

    today_ad = date.today()
    nepali_date = NepaliDate.from_gregorian(today_ad.year, today_ad.month, today_ad.day)

    # Also verify matches .today()
    assert nepali_date == NepaliDate.today()
    print(f"Today: AD {today_ad} = BS {nepali_date}")


def test_calendar_data():
    """Corrected years are used by every conversion, and impossible data is refused."""
    import json

    import npdatetime
    from npdatetime import NepaliDate

    corrected = [31, 31, 32, 31, 31, 31, 30, 29, 29, 30, 30, 30]
    built_in = [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30]
    assert sum(corrected) == sum(built_in)
    before = NepaliDate(2084, 1, 1).to_gregorian()
    try:
        for data in (
            {2083: corrected},
            json.dumps([{"year": 2083, "months": corrected}]),
        ):
            npdatetime.reset_calendar()
            assert npdatetime.check_calendar(data) == {2083: corrected}
            assert npdatetime.calendar_changes() == {}
            assert npdatetime.set_calendar(data) == {2083: corrected}
            assert npdatetime.calendar_changes() == {2083: corrected}
            assert str(NepaliDate(2083, 10, 1).add_days(-1)) == "2083-09-29"
            assert NepaliDate(2084, 1, 1).to_gregorian() == before
        for bad in (
            {2083: corrected[:11]},
            {2083: [33] + corrected[1:]},
            "<html>",
            {2083: [30] + corrected[1:]},
        ):
            try:
                npdatetime.set_calendar(bad)
            except ValueError:
                assert npdatetime.calendar_changes() == {2083: corrected}
            else:
                raise AssertionError(f"{bad} was accepted")
    finally:
        npdatetime.reset_calendar()
    assert npdatetime.calendar_changes() == {}


def test_confirmed_year():
    """A date after the last published calendar says that it can still change."""
    import npdatetime
    from npdatetime import NepaliDate

    last = npdatetime.CONFIRMED_YEAR
    assert npdatetime.confirmed_year() == last
    assert NepaliDate(last, 12, 1).is_confirmed
    assert not NepaliDate(last + 1, 1, 1).is_confirmed
    try:
        assert npdatetime.set_calendar({"confirmed": last + 1}) == {}
        assert npdatetime.confirmed_year() == last + 1
        assert NepaliDate(last + 1, 1, 1).is_confirmed
    finally:
        npdatetime.reset_calendar()
    assert npdatetime.confirmed_year() == last


if __name__ == "__main__":
    test_create_date()
    test_to_gregorian()
    test_from_gregorian()
    test_format()
    test_add_days()
    test_comparison()
    test_comparison()
    test_today_conversion()
    test_calendar_data()
    print("All Python tests passed!")


def test_panchang():
    from npdatetime import BsDate, NepaliDate

    day = NepaliDate(2083, 9, 18).panchang()
    assert day["ad"] == (2027, 1, 2)
    assert [x["name"] for x in day["tithi"]] == ["Krishna Dashami", "Krishna Ekadashi"]
    assert day["tithi"][0]["end"].startswith("2027-01-02 14:4")
    assert day["nakshatra"][0]["name_np"] == "स्वाती"
    assert day["leap_month"] is False
    assert day["sankranti"] is None
    # the moon does not set on this day
    assert NepaliDate(2083, 10, 1).panchang()["moonset"] is None
    assert BsDate(3000, 1, 1).panchang()["sankranti"]["name"] == "Mesh"


def test_festivals():
    import pytest

    from npdatetime import festivals

    year = {x["name"]: x for x in festivals(2083)}
    assert year["Tihar (Bhai Tika)"] == {
        "name": "Tihar (Bhai Tika)",
        "name_np": "तिहार (भाई टीका)",
        "holiday": True,
        "bs": (2083, 7, 25),
        "ad": (2026, 11, 11),
    }
    assert not year["Kukur Tihar"]["holiday"]
    assert festivals(5000)[0]["name"] == "New Year"
    assert {
        x["ad"] for x in festivals(2083, astronomical=True) if x["name"] == "Chhath"
    } == {(2026, 11, 15)}
    with pytest.raises(ValueError):
        festivals(0)
