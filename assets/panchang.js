/**
 * The panchang, the festivals and the astronomical calendar for the pages. The Rust library calculates them
 * (src/astronomical); here they only get the days and the clock that the pages use.
 *
 * `day` is the number of a day from 1 January 1970, as in picker.js. Moments are milliseconds, as in Date.
 */

import { CALENDARS } from "../picker.js";
import init, { BsDate, festivals, moon, moonPhase, panchang as ofDate, seasons, sky, sunDay as lightOf } from "../pkg/npdatetime_wasm.js";

await init();

export { moon, moonPhase, seasons, sky };

/** Ask once for each key. */
function kept(ask) {
  const answers = new Map();

  return (key) => {
    if (!answers.has(key)) answers.set(key, ask(key));
    return answers.get(key);
  };
}

/** The whole panchang of a day: see `NepaliDate.panchang()` of the library. */
export const panchang = kept((day) => {
  const { y, m, d } = CALENDARS.AD.parts(day);
  return ofDate(y, m, d);
});

/** Dawn, sunrise, noon, sunset and dusk of a day: see `sunDay()` of the library. */
export const sunDay = kept((day) => {
  const { y, m, d } = CALENDARS.AD.parts(day);
  return lightOf(y, m, d);
});

/** { name: "Krishna Navami", nameNp: "नवमी" }: the tithi at sunrise, which a printed calendar gives for the day. */
export const tithi = (day) => panchang(day).tithi[0];

/** What is there at a moment after the sunrise of `from`, and what comes after it. */
export function partAt(part, moment, from) {
  const runs = [];
  // A tithi or nakshatra can last from before one sunrise until after the next.
  for (let d = from; d < from + 3; d++) runs.push(...panchang(d)[part].filter((x) => x.name !== runs.at(-1)?.name));
  const i = runs.findIndex((x) => x.end > moment);
  return [runs[i], runs[i + 1]];
}

/** Sunrise and sunset in Kathmandu: ["6:55 AM", "5:20 PM"]. */
export const sun = (day) => [panchang(day).sunrise, panchang(day).sunset].map(clock);

/* ---- the clock in Nepal ---- */
const CLOCK = new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Kathmandu", hour: "numeric", minute: "2-digit" });
// The browser knows that the clocks of Nepal were 15 minutes behind those of today until 1986, and on sun time until 1920.
const ZONE = new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Kathmandu", timeZoneName: "longOffset" });

const offset = kept((year) => {
  const [, h, m, s] = ZONE.format(new Date(0).setUTCFullYear(year, 6, 1)).match(/GMT\+(\d+):(\d+)(?::(\d+))?/);
  return (h * 3600 + m * 60 + Number(s || 0)) * 1000;
});

/** The time on the clock on that day, to the nearest minute. */
export const clock = (moment) => CLOCK.format(moment + 30000);
/** The day it is in Nepal at a moment, by the clock of that time. */
export const dayOf = (moment) => Math.floor((moment + 30000 + offset(new Date(moment).getUTCFullYear())) / 86400000);

/** The moment at which a day begins. */
export const midnight = (day) => day * 86400000 - offset(CALENDARS.AD.parts(day).y);

/* ---- the astronomical calendar ---- */
const starts = kept((year) => BsDate.monthStarts(year));

/** Like CALENDARS.BS in picker.js, for any year: a month begins on the day of its sankranti. */
export const SKY = {
  min: 1,
  max: 9999,
  len: (y, m) => starts(y)[m] - starts(y)[m - 1],
  serial: (y, m, d) => starts(y)[m - 1] + d - 1,
  parts(day) {
    let y = CALENDARS.AD.parts(day).y + 57;
    if (starts(y)[0] > day) y--;
    const m = starts(y).findLastIndex((start) => start <= day) + 1;
    return { y, m, d: day - starts(y)[m - 1] + 1 };
  },
};

/* ---- festivals ---- */
const ofYear = (calendar) =>
  kept((year) => {
    const days = new Map();

    for (const festival of festivals(year, calendar === SKY)) {
      const day = calendar.serial(...festival.bs);
      days.set(day, [...(days.get(day) || []), festival]);
    }

    return days;
  });

const official = ofYear(CALENDARS.BS);
const astronomical = ofYear(SKY);

/** What the patro prints on a day: [{ name, nameNp, holiday }], holidays first. */
export const events = (day, calendar) => (calendar === SKY ? astronomical : official)(calendar.parts(day).y).get(day) || [];
