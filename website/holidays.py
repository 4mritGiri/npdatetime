"""Writes docs/assets/festivals.json for the patro: make holidays

There are no dates in it, only the rules from which the patro calculates them: those of the holidays in
django-npdt, and below those of the days that a patro marks although they are not in that list.
"""

import json
from datetime import date
from pathlib import Path

from npdt.holidays import NepalPublicHolidays as Holidays

OUT = Path(__file__).parents[1] / "docs/assets/festivals.json"

# The first BS year of a day that has not always been there.
SINCE = {"Constitution Day": 2072, "Labour Day": 1947}

# As Holidays.FESTIVALS: BS month that begins in the lunar month, tithi, hour at which it must be there.
# Compared with the published calendar of 2083, and where it was at hand with those of 2081 and 2082.
FESTIVALS = (
    (1, 30, 6, "Mata Tirtha Aunsi (Mother's Day)", "मातातीर्थ औंसी (आमाको मुख हेर्ने दिन)"),
    (2, 3, 6, "Akshaya Tritiya", "अक्षय तृतीया"),
    (4, 11, 6, "Harishayani Ekadashi", "हरिशयनी एकादशी"),
    (4, 15, 6, "Guru Purnima", "गुरु पूर्णिमा"),
    (5, 5, 6, "Naag Panchami", "नाग पञ्चमी"),
    (7, 28, 6, "Kaag Tihar", "काग तिहार"),
    (7, 29, 6, "Kukur Tihar", "कुकुर तिहार"),
    (8, 11, 12, "Haribodhini Ekadashi", "हरिबोधिनी एकादशी"),
    (8, 29, 6, "Bala Chaturdashi", "बाला चतुर्दशी"),
    (9, 5, 6, "Vivah Panchami", "विवाह पञ्चमी"),
    (9, 15, 6, "Yomari Punhi", "योमरी पुन्ही"),
    (11, 1, 6, "Sonam Lhosar", "सोनाम ल्होसार"),
    (12, 1, 6, "Gyalpo Lhosar", "ग्याल्पो ल्होसार"),
    (12, 30, 6, "Ghode Jatra", "घोडे जात्रा"),
)
# Month, day, first BS year, name, Nepali name.
FIXED = (
    (2, 15, 2065, "Republic Day", "गणतन्त्र दिवस"),
    (3, 15, 0, "Asar 15 (Ropain)", "असार १५ (रोपाइँ)"),
    (4, 1, 0, "Saune Sankranti", "साउने सक्रान्ति"),
    (9, 15, 0, "Tamu Lhosar", "तमु ल्होसार"),
    (9, 27, 1975, "Prithvi Jayanti", "पृथ्वी जयन्ती"),
    (10, 16, 2012, "Martyrs' Day", "शहीद दिवस"),
    (11, 7, 2008, "Democracy Day", "प्रजातन्त्र दिवस"),
)
FIXED_AD = (
    (3, 8, 2035, "Women's Day", "नारी दिवस"),
    (12, 25, 1975, "Christmas", "क्रिसमस"),
)


def build():
    def fixed(holidays, marked):
        rows = [[m, d, SINCE.get(en, 0), en, ne, True] for (m, d), (en, ne) in holidays.items()]
        return rows + [[*row, False] for row in marked]

    return {
        # month, tithi, hour, name, Nepali name, is it a holiday
        "tithi": [[*row, True] for row in Holidays.FESTIVALS] + [[*row, False] for row in FESTIVALS],
        # month, day, first BS year, name, Nepali name, is it a holiday
        "bs": fixed(Holidays.FIXED_HOLIDAYS, FIXED),
        "ad": fixed(Holidays.FIXED_AD_HOLIDAYS, FIXED_AD),
        # BS year, name, and the published day where it is not the calculated one, in days from 1 January 1970
        "published": [[year, name, (day - date(1970, 1, 1)).days] for (year, name), day in Holidays.PUBLISHED.items()],
    }


if __name__ == "__main__":
    rows = ",\n".join(
        f'  "{key}": [\n' + ",\n".join("    " + json.dumps(row, ensure_ascii=False) for row in value) + "\n  ]"
        for key, value in build().items()
    )
    OUT.write_text("{\n" + rows + "\n}\n", encoding="utf-8")
