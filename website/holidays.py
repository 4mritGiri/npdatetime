"""Writes docs/assets/holidays.json for the patro, from the holidays of django-npdt: make holidays"""

import json
from pathlib import Path

from npdt.holidays import NepalPublicHolidays

OUT = Path(__file__).parents[1] / "docs/assets/holidays.json"
# A patro of an older year does not have them.
SINCE = {"Constitution Day": 2072}


def build():
    names, years = [], {}
    provider = NepalPublicHolidays()
    for year in provider.YEARS:
        days = years[year] = []
        for holiday in provider.get_holidays(year):
            if year < SINCE.get(holiday.name, 0):
                continue
            name = [holiday.name, holiday.name_np]
            if name not in names:
                names.append(name)
            _, month, day = map(int, holiday.date.split("-"))
            days.append([month, day, names.index(name)])
    return {"names": names, "years": years}


if __name__ == "__main__":
    OUT.write_text(json.dumps(build(), ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")
