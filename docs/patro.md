---
template: patro.html
title: Nepali patro - calendar with panchang, festivals and holidays
description: The Nepali calendar with the whole panchang of every day - tithi, nakshatra, yoga, karana, sunrise, moonrise, Rahu kaal and choghadiya - and festivals. From a table of months for BS 1975 to 2100, astronomical for any year.
hide:
  - navigation
  - toc
---

## About this patro

**Where do the dates come from?** There is no list of dates behind this page, except the month lengths of the official calendar and a few published festival days. The panchang and the festivals are calculated from the positions of the sun and the moon as seen from Kathmandu. A day has the tithi that is there at sunrise, as in a printed patro.

**What is the astronomical calendar?** A Nepali month begins when the sun enters a new sign, its sankranti. The official calendar follows that with its own rules. Its table here goes up to 2100, but Nepal finalizes each year only shortly before it begins, so [later years can change](accuracy.md#future-years). The astronomical one begins each month on the day of the sankranti itself, so it works for any year from BS 1 to 9999. Between 1975 and 2100 it agrees with the official calendar for 74% of months, and the others differ by one day. Use the official one for papers and payments.

**How exact are the times?** From 1975 to 2100 they are within about two minutes of the Swiss Ephemeris, a standard used by astronomers and astrologers. Other patros can differ by more, as some use older methods. In far years the times can be off by many minutes, because nobody knows exactly how fast the Earth turned or will turn. Then a tithi or a month can also fall on the neighbouring day. AD dates before 1582 are in today's calendar, not in the Julian one of that time.

**What is choghadiya (दिन फल, रात्रि फल)?** The time from sunrise to sunset has eight equal parts, and so has the night. The weekday decides which of seven names comes first. By tradition Amrit, Shubh and Labh are good for beginning something, and Char is used for journeys. Between midnight and sunrise the night still belongs to the day before.

**Where do the numbers of the moon come from?** They are calculated each second for Kathmandu: the direction from north by east, the height with the bending of light by the air, and the distance from the centre of the Earth. They agree with astronomical tables to about 0.1 degrees, and the distance to about 50 km. The picture is turned as the moon is in the sky. Its colour and its craters are from [maps of NASA's Scientific Visualization Studio](https://svs.gsfc.nasa.gov/4720){ rel="noopener" }, and your browser puts the sunlight of that moment on them. The curves show a whole day, from midnight to midnight, and the white line is the horizon. The photo of the sun is courtesy of NASA/SDO and the AIA science team. It is taken in ultraviolet light, which has no colour, so its gold is chosen. The Earth is from [NASA's Blue Marble](https://svs.gsfc.nasa.gov/2915){ rel="noopener" }. In the model of the lunar month the moon goes around evenly, and the sizes are not to scale.

**How are festivals found?** Most depend on a tithi. Dashain's Tika, for example, is on the tenth tithi of the bright half of Ashwin. Each has a rule: the lunar month, the tithi, and the hour at which that tithi must be there. Leap months are passed over. National days have a fixed date.

**Are the festivals official?** The government's calendar committee has the last word. Holidays of the years 2075 to 2083 were compared with published calendars, and six days that the committee chose differently are corrected. In all other years a festival can be a day earlier or later than announced.

**Is every holiday here?** No. These are the main national holidays and festivals. Local holidays, and days that the government adds during a year, are not included. Saturdays and Sundays are red, as on the other calendars of this site. Your office can have other days off.

**Can I use this in my software?** The [date picker](picker.md) shows BS dates and the tithi, and this page uses nothing else than the library. It gives the same panchang and festivals in [JavaScript](javascript.md), [Python](python.md), [Rust](rust.md) and [PHP](php.md), and the holidays in [Django](django.md).
