---
title: Convert Nepali dates in Python
description: Convert BS and AD dates in Python with npdatetime. Formatting, date arithmetic, fiscal year and tithi.
---

# Python

```bash
pip install npdatetime
```

Built for Python 3.9 and later on Linux (x86-64), macOS (Apple silicon) and Windows. Elsewhere pip builds it, which
needs Rust. The work is done by the Rust library.

--8<-- "docs/includes/future.md"

## Convert

```python
from datetime import date
from npdatetime import NepaliDate

bs = NepaliDate(2083, 9, 16)
ad = date(*bs.to_gregorian())                                  # 2026-12-31

bs = NepaliDate.from_gregorian(ad.year, ad.month, ad.day)      # 2083-09-16
today = NepaliDate.today()
```

A date that does not exist raises `ValueError`.

## Format

```python
bs.format("%Y-%m-%d")      # 2083-09-16
bs.format("%d %B %Y")      # 16 Poush 2083
bs.format_unicode()        # १६ पौष २०८३
```

--8<-- "docs/includes/format.md"

## Calculate

```python
bs.add_days(90)            # 2083-12-17
bs.fiscal_year             # 2083/84
bs.fiscal_quarter          # 2
bs.tithi()                 # Krishna Ashtami, the lunar day at sunrise in Kathmandu
bs < NepaliDate(2084, 1, 1)                                    # True
NepaliDate(2084, 1, 1).to_ordinal() - bs.to_ordinal()          # days between
```

## Panchang and festivals

```python
from npdatetime import festivals

day = NepaliDate(2083, 9, 18).panchang()
day["tithi"][0]["name"]        # Krishna Dashami, and it can change during the day
day["nakshatra"][0]["end"]     # 2027-01-02 19:34:40, Nepal time
day["sunrise"]                 # 2027-01-02 06:54:42
day["moon_phase"]["name_np"]   # घट्दो अर्धचन्द्र
[x["name"] for x in day["day_choghadiya"] if x["good"]]   # Shubh, Labh and Amrit, each with start and end

for x in festivals(2083):      # also for years before 1975 and after 2100
    if x["holiday"]:
        print(x["ad"], x["name"], x["name_np"])   # (2026, 4, 14) New Year नयाँ वर्ष
```

Festivals are calculated from their tithi. The government can announce the neighbouring day. See the [patro](patro.md).

## Your own calendar

```python
import npdatetime

npdatetime.set_calendar({2083: [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30]})
npdatetime.calendar_changes()   # the years that differ from the built-in calendar
npdatetime.reset_calendar()
```

It counts for the whole process, so set it when the program starts. See [accuracy](accuracy.md).
