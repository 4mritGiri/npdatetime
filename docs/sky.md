---
template: sky.html
title: Sun, moon and night sky over Kathmandu
description: Sunrise, sunset, twilight, moonrise, moonset and day length in Kathmandu for every day, with the sun and the moon of this second and a night sky map with stars, constellations and planets.
hide:
  - navigation
  - toc
---

## About this page

**Where do the numbers come from?** Your browser calculates them with the [Rust library](rust.md) of this project, for Kathmandu. Nothing is asked from a server. The sun agrees with an ephemeris to about 0.03 degrees, and sunrise, sunset and twilight to about half a minute. Elsewhere in Nepal the sun rises up to some minutes earlier in the east and later in the west.

**What are the three twilights?** In civil twilight the sun is less than 6 degrees below the horizon, and you can still read outside. In nautical twilight, to 12 degrees, the horizon can still be seen. In astronomical twilight, to 18 degrees, the faintest stars come out. Then it is night.

**What about the mountains?** The times are for a flat horizon. In a valley the sun comes later over the hills and goes earlier.

**Why is the sun not highest at 12 o'clock?** Nepal has the time of a line that passes near Gaurishankar, east of Kathmandu. Also the Earth is tilted, and faster on its orbit in January than in July. So noon moves by about half an hour through the year.

**What is on the map?** All stars that one can see well without a telescope, the 88 constellations, the Milky Way, and the five planets of the panchang: Mercury, Venus, Mars, Jupiter and Saturn. From 1800 to 2050 the planets are within about 0.2 degrees. The sun, the moon and the planets are drawn larger than they are. By day the stars are shown too, though you can't see them then. Comets and satellites are not on the map.

**Whose stars are they?** The stars, lines and names are from [d3-celestial](https://github.com/ofrohn/d3-celestial){ rel="noopener" } by Olaf Frohn. The moon is from [maps of NASA's Scientific Visualization Studio](https://svs.gsfc.nasa.gov/4720){ rel="noopener" }. The sun is a photo in ultraviolet light, coloured gold, courtesy of NASA/SDO and the AIA science team. The planets are calculated from [tables of NASA's Jet Propulsion Laboratory](https://ssd.jpl.nasa.gov/planets/approx_pos.html){ rel="noopener" }.

**Can I use this in my software?** Yes. In [JavaScript](javascript.md) there are `sky()`, `moon()`, `sunDay()` and `seasons()`. In [Rust](rust.md) they are `Sun`, `Moon`, `SunDay`, `planets` and `seasons`. The [patro](patro.md) has the panchang of each day.
