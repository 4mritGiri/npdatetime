# NPDateTime - Python

Fast Nepali (Bikram Sambat) datetime library for Python, powered by Rust.

> **Future BS dates can change.** Nepal finalizes the calendar of each year only shortly before the year begins. Update
> npdatetime every year, or [use your own calendar data](#your-own-calendar-data). For contracts, store the AD date too.
> [More about future years](https://4mritgiri.github.io/npdatetime/accuracy/#future-years)

## Installation

```bash
pip install npdatetime
# or with uv
uv add npdatetime
```

## Quick Start

```python
from npdatetime import NepaliDate

# Create a Nepali date
date = NepaliDate(2077, 5, 19)
print(date)  # 2077-05-19

# Convert to Gregorian
year, month, day = date.to_gregorian()
print(f"{year}-{month:02d}-{day:02d}")  # 2020-09-04

# Create from Gregorian
date = NepaliDate.from_gregorian(2020, 9, 4)
print(date)  # 2077-05-19

# Get today's date
today = NepaliDate.today()
print(today)

# Format dates
formatted = date.format("%d %B %Y")
print(formatted)  # 19 Bhadra 2077

# Date arithmetic
future = date.add_days(30)
print(future)
```

## Your own calendar data

If you have corrected BS month lengths, every conversion can use them:

```python
import npdatetime

npdatetime.set_calendar({2083: [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30]})  # or JSON text
npdatetime.calendar_changes()  # the years that differ from the built-in calendar
npdatetime.reset_calendar()
```

`check_calendar(data)` checks without using it. Both raise `ValueError` when the data
cannot be right. The calendar belongs to the process: set it when the program starts.

## Is the year final?

```python
NepaliDate(2090, 5, 10).is_confirmed           # False: this date can still move by a day
npdatetime.confirmed_year()                    # the last BS year whose calendar is published
npdatetime.set_calendar({"confirmed": 2084})   # when the next one is, before you update
```

## Features

- ⚡ **Blazing Fast**: 100x faster than pure Python implementations
- 🎯 **Tested**: Every day from BS 1975 to 2100 converts to AD and back
- 🔧 **Simple API**: Pythonic interface with full type hints
- 🌍 **Battle-tested**: Rust core ensures reliability

## License

MIT
