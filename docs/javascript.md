---
title: Convert Nepali dates in JavaScript
description: BS and AD conversion in the browser or a bundler with the npdatetime WebAssembly library.
---

# JavaScript conversion

For a date field, use the [date picker](picker.md). To convert dates in your own code, use the WebAssembly library in the
same package.

```bash
npm install @4mritgiri/npdatetime
```

```javascript
import init, { NepaliDate } from "@4mritgiri/npdatetime/pkg/npdatetime_wasm.js";

await init(); // once, before anything else

const bs = new NepaliDate(2083, 9, 16);
bs.toGregorian();                          // Int32Array [2026, 12, 31]
NepaliDate.fromGregorian(2026, 12, 31);    // 2083-09-16
bs.format("%d %B %Y");                     // 16 Poush 2083
bs.formatUnicode();                        // १६ पौष २०८३
bs.addDays(90).toString();                 // 2083-12-17
bs.fiscalYear;                             // 2083/84
bs.fiscalQuarter;                          // 2
bs.tithi();                                // Krishna Ashtami, the lunar day at sunrise in Kathmandu
```

--8<-- "docs/includes/future.md"

Call `free()` on dates you make in large numbers. They live outside JavaScript's own memory.

--8<-- "docs/includes/format.md"

## Panchang and festivals

```javascript
import { festivals, moon, seasons, sky, sunDay } from "@4mritgiri/npdatetime/pkg/npdatetime_wasm.js";

const day = new NepaliDate(2083, 9, 18).panchang();
day.tithi[0].name;                         // Krishna Dashami, and it can change during the day
new Date(day.nakshatra[0].end);            // moments are milliseconds, as in Date
new Date(day.sunrise);
day.moonPhase.nameNp;                      // घट्दो अर्धचन्द्र
day.dayChoghadiya.filter((x) => x.good);   // Shubh, Labh and Amrit, each with start and end; nightChoghadiya too

moon(Date.now());                          // { altitude, azimuth, distance, lit, nextFull, rise, set, … } from Kathmandu
sky(Date.now()).sun.altitude;              // below 0 it is down; also moon, and planets from Mercury to Saturn
sunDay(2027, 1, 2).civilDawn;              // first light of an AD date; also sunrise, noon, sunset, nauticalDusk, …
seasons(2027)[0];                          // { name: "March equinox", nameNp: "वसन्त विषुव", at: … }

// also for years before 1975 and after 2100
festivals(2083).filter((x) => x.holiday);  // [{ name: "New Year", nameNp: "नयाँ वर्ष", bs: [2083, 1, 1], ad: [2026, 4, 14], … }, …]
```

Festivals are calculated from their tithi. The government can announce the neighbouring day. See the [patro](patro.md), and the [sky](sky.md) for the sun, the moon and the stars.

## Your own calendar

```javascript
import { resetCalendar, setCalendar } from "@4mritgiri/npdatetime/pkg/npdatetime_wasm.js";

setCalendar('{"2083": [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30]}');
resetCalendar();
```

To change the picker and the library together, use `NepaliDatePicker.useCalendar(data)`. See [accuracy](accuracy.md).
