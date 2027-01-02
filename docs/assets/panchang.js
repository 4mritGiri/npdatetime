/**
 * The sun and the moon over Kathmandu, and what a panchang reads from them, for any year.
 * Nothing here is a table of dates. Positions are after Jean Meeus, Astronomical Algorithms (chapters 25 and 47).
 * The series, the Lahiri ayanamsa and the sankranti rule are those of the Rust library.
 *
 * `day` is the number of a day from 1 January 1970, as in picker.js. `t` is a moment in days from noon UTC on 1 January 2000.
 */
const LATITUDE = 27.7172;
const LONGITUDE = 85.324;
const NEPAL_TIME = 5.75 / 24;
const EPOCH = 10957; // the day of 1 January 2000
const rad = Math.PI / 180;
const sin = (x) => Math.sin(x * rad);
const cos = (x) => Math.cos(x * rad);
const turn = (x) => ((x % 360) + 360) % 360;
const half = (x) => turn(x + 180) - 180;

/* ------------------------------------------------------------------ */
/* Positions                                                           */
/* ------------------------------------------------------------------ */

// D, M, M', F and the size in units of 0.0001 degrees: Meeus, table 47.A, above 0.001 degrees.
const MOON = [
  [0, 0, 1, 0, 62887.74], [2, 0, -1, 0, 12740.27], [2, 0, 0, 0, 6583.14], [0, 0, 2, 0, 2136.18], [0, 1, 0, 0, -1851.16], [0, 0, 0, 2, -1143.32],
  [2, 0, -2, 0, 587.93], [2, -1, -1, 0, 570.66], [2, 0, 1, 0, 533.22], [2, -1, 0, 0, 457.58], [0, 1, -1, 0, -409.23], [1, 0, 0, 0, -347.2],
  [0, 1, 1, 0, -303.83], [2, 0, 0, -2, 153.27], [0, 0, 1, 2, -125.28], [0, 0, 1, -2, 109.8], [4, 0, -1, 0, 106.75], [0, 0, 3, 0, 100.34],
  [4, 0, -2, 0, 85.48], [2, 1, -1, 0, -78.88], [2, 1, 0, 0, -67.66], [1, 0, -1, 0, -51.63], [1, 1, 0, 0, 49.87], [2, -1, 1, 0, 40.36],
  [2, 0, 2, 0, 39.94], [4, 0, 0, 0, 38.61], [2, 0, -3, 0, 36.65], [0, 1, -2, 0, -26.89], [2, 0, -1, 2, -26.02], [2, -1, -2, 0, 23.9],
  [1, 0, 1, 0, -23.48], [2, -2, 0, 0, 22.36], [0, 1, 2, 0, -21.2], [0, 2, 0, 0, -20.69], [2, -2, -1, 0, 20.48], [2, 0, 1, -2, -17.73],
  [2, 0, 0, 2, -15.95], [4, -1, -1, 0, 12.15], [0, 0, 2, 2, -11.1],
];
// The same for its latitude, table 47.B, in degrees.
const MOON_LATITUDE = [
  [0, 0, 0, 1, 5.128122], [0, 0, 1, 1, 0.280602], [0, 0, 1, -1, 0.277693], [2, 0, 0, -1, 0.173237], [2, 0, -1, 1, 0.055413], [2, 0, -1, -1, 0.046271], [2, 0, 0, 1, 0.032573],
];

/** Seconds that the turning Earth is behind an even clock (delta T, after Espenak and Meeus). Far from today it is an estimate. */
function clockError(t) {
  const y = 2000 + t / 365.25;
  const u = y - 2000;
  const far = -20 + 32 * ((y - 1820) / 100) ** 2;
  if (y > 500 && y < 1600) {
    const c = (y - 1000) / 100;
    return 1574.2 + c * (-556.01 + c * (71.23472 + c * (0.319781 + c * (-0.8503463 + c * (-0.005050998 + c * 0.0083572073)))));
  }
  if (y < 1700 || y > 2150) return far;
  if (y < 1900) return 8;
  if (y < 2005) return 0.63 * (y - 1900);
  return y < 2050 ? 62.92 + 0.32217 * u + 0.005589 * u * u : far - 0.5628 * (2150 - y);
}
const centuries = (t) => (t + clockError(t) / 86400) / 36525;
const nutation = (T) => -0.00478 * sin(125.04 - 1934.136 * T);
const ayanamsa = (T) => 23.857092 + 1.396971 * T + 0.000308 * T * T;
const tilt = (T) => 23.4392911 - 0.0130042 * T;

function sunAt(T) {
  const M = 357.5291092 + 35999.0502909 * T - 0.0001536 * T * T;
  const centre = (1.914602 - 0.004817 * T - 0.000014 * T * T) * sin(M) + (0.019993 - 0.000101 * T) * sin(2 * M) + 0.000289 * sin(3 * M);
  return 280.46646 + 36000.76983 * T + 0.0003032 * T * T + centre - 0.00569 + nutation(T);
}

function moonAt(T, withLatitude) {
  const T2 = T * T;
  const T3 = T2 * T;
  const T4 = T3 * T;
  const L = 218.3164477 + 481267.88123421 * T - 0.0015786 * T2 + T3 / 538841 - T4 / 65194000;
  const D = 297.8501921 + 445267.1114034 * T - 0.0018819 * T2 + T3 / 545868 - T4 / 113065000;
  const M = 357.5291092 + 35999.0502909 * T - 0.0001536 * T2 + T3 / 24490000;
  const N = 134.9633964 + 477198.8675055 * T + 0.0087414 * T2 + T3 / 69699 - T4 / 14712000;
  const F = 93.272095 + 483202.0175233 * T - 0.0036539 * T2 - T3 / 3526000 + T4 / 863310000;
  const E = 1 - 0.002516 * T - 0.0000074 * T2;
  const sum = (terms) => terms.reduce((all, [d, m, n, f, size]) => all + size * E ** Math.abs(m) * sin(d * D + m * M + n * N + f * F), 0);
  const more = 39.58 * sin(119.75 + 131.849 * T) + 19.62 * sin(L - F) + 3.18 * sin(53.09 + 479264.29 * T);
  const longitude = L + (sum(MOON) + more) / 1e4 + nutation(T);
  return withLatitude ? [longitude, sum(MOON_LATITUDE)] : longitude;
}

/* What a panchang is made of, in degrees at a moment. Each only ever grows. */
const sunSign = (t) => turn(sunAt(centuries(t)) - ayanamsa(centuries(t)));
const moonSign = (t) => turn(moonAt(centuries(t)) - ayanamsa(centuries(t)));
const elongation = (t) => turn(moonAt(centuries(t)) - sunAt(centuries(t)));
const sunAndMoon = (t) => turn(sunSign(t) + moonSign(t));
const SPEED = new Map([[sunSign, 0.9856], [moonSign, 13.1764], [elongation, 12.1907], [sunAndMoon, 14.162]]);

/** The moment nearest to `near` at which the angle is `target`. */
function when(angle, target, near) {
  let t = near;
  for (let i = 0; i < 40; i++) {
    const step = half(target - angle(t)) / SPEED.get(angle);
    t += step;
    if (Math.abs(step) < 1e-6) break;
  }
  return t;
}
/** The first moment after `t` at which the angle is `target`. */
const next = (angle, target, t) => when(angle, target, t + turn(target - angle(t)) / SPEED.get(angle));

/** The parts of a circle that are passed from `start` to `end`: [{ index, from, until }]. */
function parts(angle, size, start, end) {
  const count = Math.round(360 / size);
  const out = [];
  let index = Math.floor(angle(start) / size);
  let from = when(angle, index * size, start - (angle(start) - index * size) / SPEED.get(angle));
  while (from < end) {
    const until = when(angle, ((index + 1) % count) * size, from + size / SPEED.get(angle));
    out.push({ index, from, until });
    index = (index + 1) % count;
    from = until;
  }
  return out;
}

/* ------------------------------------------------------------------ */
/* Clock and days                                                      */
/* ------------------------------------------------------------------ */

const date = (t) => new Date(Date.UTC(2000, 0, 1, 12) + t * 86400000);
const CLOCK = new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Kathmandu", hour: "numeric", minute: "2-digit" });
// The browser knows that the clocks of Nepal were 15 minutes behind those of today until 1986, and on sun time until 1920.
const ZONE = new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Kathmandu", timeZoneName: "longOffset" });
const offsets = new Map();
function offset(t) {
  const year = date(t).getUTCFullYear();
  if (!offsets.has(year)) {
    const [, h, m, s] = ZONE.format(date(t)).match(/GMT\+(\d+):(\d+)(?::(\d+))?/);
    offsets.set(year, (Number(h) + m / 60 + (s || 0) / 3600) / 24);
  }
  return offsets.get(year);
}
/** The time on the clock in Nepal on that day, to the nearest minute. */
export const clock = (t) => CLOCK.format(date(t + 30 / 86400));
/** The day it is in Nepal at a moment, by the clock of that time. */
export const dayOf = (t) => Math.floor(t + 30 / 86400 + 0.5 + offset(t)) + EPOCH;
const midnight = (day) => day - EPOCH - 0.5 - offset(day - EPOCH);

/* ------------------------------------------------------------------ */
/* Rising and setting                                                  */
/* ------------------------------------------------------------------ */

function sunTimes(day) {
  const noon = day - EPOCH - LONGITUDE / 360;
  const T = centuries(noon);
  const longitude = sunAt(T);
  // The sun is at its highest when its mean longitude, less its right ascension, has been made good.
  const ascension = Math.atan2(cos(tilt(T)) * sin(longitude), cos(longitude)) / rad;
  const transit = noon - half(280.46646 + 36000.76983 * T + 0.0003032 * T * T - 0.0057183 - ascension) / 360;
  const declination = Math.asin(sin(tilt(T)) * sin(longitude)) / rad;
  const angle = Math.acos((sin(-0.833) - sin(LATITUDE) * sin(declination)) / (cos(LATITUDE) * cos(declination))) / (2 * Math.PI);
  return [transit - angle, transit + angle];
}

function moonHeight(t) {
  const T = centuries(t);
  const [longitude, latitude] = moonAt(T, true);
  const e = tilt(T);
  const ascension = Math.atan2(sin(longitude) * cos(e) - Math.tan(latitude * rad) * sin(e), cos(longitude)) / rad;
  const declination = Math.asin(sin(latitude) * cos(e) + cos(latitude) * sin(e) * sin(longitude)) / rad;
  const hour = 280.46061837 + 360.98564736629 * t + LONGITUDE - ascension;
  // 0.125 is the height of its centre when its upper edge is on the horizon.
  return Math.asin(sin(LATITUDE) * sin(declination) + cos(LATITUDE) * cos(declination) * cos(hour)) / rad - 0.125;
}
/** Moonrise and moonset between midnight and midnight. About once a month one of them does not happen. */
function moonTimes(day) {
  const start = midnight(day);
  const out = { rise: null, set: null };
  for (let i = 0; i < 48; i++) {
    let [a, b] = [start + i / 48, start + (i + 1) / 48];
    const up = moonHeight(b) > 0;
    if (moonHeight(a) > 0 === up) continue;
    while (b - a > 1e-5) {
      const middle = (a + b) / 2;
      if (moonHeight(middle) > 0 === up) b = middle;
      else a = middle;
    }
    out[up ? "rise" : "set"] = b;
  }
  return out;
}

/* ------------------------------------------------------------------ */
/* The calculated calendar                                             */
/* ------------------------------------------------------------------ */

const starts = new Map();
/** The moment of the sankranti that begins a BS month. The sun returns to the same star after 365.25636 days. */
function sankranti(y, m) {
  const k = y * 12 + m - 1;
  if (!starts.has(k)) starts.set(k, when(sunSign, ((m - 1) % 12) * 30, (y - 2083) * 365.256363 + 9600 + (m - 1) * 30.44));
  return starts.get(k);
}
const monthStart = (y, m) => Math.floor(sankranti(y, m) + NEPAL_TIME + 0.5) + EPOCH;

/** Like CALENDARS.BS in picker.js, for any year: a month begins on the day of its sankranti, as in `BsDate` of the library. */
export const SKY = {
  min: 1,
  max: 9999,
  len: (y, m) => monthStart(y, m + 1) - monthStart(y, m),
  serial: (y, m, d) => monthStart(y, m) + d - 1,
  parts(day) {
    let y = 2083 + Math.floor((day - monthStart(2083, 1)) / 365.256363);
    while (monthStart(y + 1, 1) <= day) y++;
    while (monthStart(y, 1) > day) y--;
    let m = Math.min(12, Math.floor((day - monthStart(y, 1)) / 32) + 1);
    while (m < 12 && monthStart(y, m + 1) <= day) m++;
    return { y, m, d: day - monthStart(y, m) + 1 };
  },
};

/* ------------------------------------------------------------------ */
/* Names                                                               */
/* ------------------------------------------------------------------ */

const names = (en, ne) => {
  const nepali = ne.split(" ");
  return en.split(" ").map((x, i) => ({ en: x.replace("_", " "), ne: nepali[i].replace("_", " ") }));
};
const TITHIS = names(
  "Pratipada Dwitiya Tritiya Chaturthi Panchami Shashthi Saptami Ashtami Navami Dashami Ekadashi Dwadashi Trayodashi Chaturdashi",
  "प्रतिपदा द्वितीया तृतीया चतुर्थी पञ्चमी षष्ठी सप्तमी अष्टमी नवमी दशमी एकादशी द्वादशी त्रयोदशी चतुर्दशी",
);
const NAKSHATRAS = names(
  "Ashwini Bharani Krittika Rohini Mrigashira Ardra Punarvasu Pushya Ashlesha Magha Purva_Phalguni Uttara_Phalguni Hasta Chitra Swati Vishakha Anuradha Jyeshtha Mula Purva_Ashadha Uttara_Ashadha Shravana Dhanishtha Shatabhisha Purva_Bhadrapada Uttara_Bhadrapada Revati",
  "अश्विनी भरणी कृत्तिका रोहिणी मृगशिरा आर्द्रा पुनर्वसु पुष्य आश्लेषा मघा पूर्वाफाल्गुनी उत्तराफाल्गुनी हस्त चित्रा स्वाती विशाखा अनुराधा ज्येष्ठा मूल पूर्वाषाढा उत्तराषाढा श्रवण धनिष्ठा शतभिषा पूर्वाभाद्रपदा उत्तराभाद्रपदा रेवती",
);
const YOGAS = names(
  "Vishkambha Priti Ayushman Saubhagya Shobhana Atiganda Sukarma Dhriti Shula Ganda Vriddhi Dhruva Vyaghata Harshana Vajra Siddhi Vyatipata Variyana Parigha Shiva Siddha Sadhya Shubha Shukla Brahma Indra Vaidhriti",
  "विष्कम्भ प्रीति आयुष्मान् सौभाग्य शोभन अतिगण्ड सुकर्मा धृति शूल गण्ड वृद्धि ध्रुव व्याघात हर्षण वज्र सिद्धि व्यतीपात वरीयान् परिघ शिव सिद्ध साध्य शुभ शुक्ल ब्रह्म इन्द्र वैधृति",
);
const KARANAS = names("Bava Balava Kaulava Taitila Gara Vanija Vishti Shakuni Chatushpada Naga Kimstughna", "बव बालव कौलव तैतिल गर वणिज विष्टि शकुनि चतुष्पद नाग किंस्तुघ्न");
const RASHIS = names("Mesh Vrisha Mithun Karkat Simha Kanya Tula Vrishchik Dhanu Makar Kumbha Meen", "मेष वृष मिथुन कर्कट सिंह कन्या तुला वृश्चिक धनु मकर कुम्भ मीन");
const SEASONS = names("Basanta Grishma Barsha Sharad Hemanta Shishir", "वसन्त ग्रीष्म वर्षा शरद् हेमन्त शिशिर");
// A lunar month has the name of the solar month that ends in it, so the one of the Mesh sankranti is Chaitra.
const LUNAR = names("Chaitra Baisakh Jestha Ashadh Shrawan Bhadra Ashwin Kartik Mangsir Poush Magh Falgun", "चैत्र वैशाख ज्येष्ठ आषाढ श्रावण भाद्र आश्विन कार्तिक मार्गशीर्ष पौष माघ फाल्गुन");

function tithiName(index) {
  const k = index % 15;
  if (k === 14) return index === 14 ? { en: "Purnima", ne: "पूर्णिमा" } : { en: "Aunsi", ne: "औंसी" };
  return { en: `${index < 15 ? "Shukla" : "Krishna"} ${TITHIS[k].en}`, ne: TITHIS[k].ne };
}
// Half tithis: seven of them come round eight times, four come once.
const karanaName = (index) => KARANAS[index === 0 ? 10 : index > 56 ? index - 50 : (index - 1) % 7];

/* ------------------------------------------------------------------ */
/* For the pages                                                       */
/* ------------------------------------------------------------------ */

/** { en: "Krishna Navami", ne: "नवमी" }: the tithi at sunrise, which a printed calendar gives for the day. */
export const tithi = (day) => tithiName(Math.floor(elongation(sunTimes(day)[0]) / 12));

/** Sunrise and sunset in Kathmandu: ["6:55 AM", "5:20 PM"]. */
export const sun = (day) => sunTimes(day).map(clock);

// Which eighth of the daylight, from Sunday to Saturday.
const EIGHTHS = { rahu: [8, 2, 7, 5, 6, 4, 3], yama: [5, 4, 3, 2, 1, 7, 6], gulika: [7, 6, 5, 4, 3, 2, 1] };

/** The whole panchang of a day, from sunrise to the next sunrise. Moments are `t`, for clock() and dayOf(). */
export function panchang(day) {
  const [rise, set] = sunTimes(day);
  const [nextRise] = sunTimes(day + 1);
  const named = (list, name) => list.map((x) => ({ ...x, ...name(x.index) }));
  const angle = elongation(rise);
  const index = Math.floor(angle / 12);

  // The lunar month runs from new moon to new moon. Without a sankranti in it, it is a leap month.
  const newMoon = when(elongation, 0, rise - angle / SPEED.get(elongation));
  const following = next(elongation, 0, newMoon + 1);
  const sign = Math.floor(sunSign(newMoon) / 30);
  const leap = Math.floor(sunSign(following) / 30) === sign;
  const amanta = (sign + 1) % 12;
  const dark = index >= 15;

  const solar = SKY.parts(day);
  const entry = solar.d === 1 ? sankranti(solar.y, solar.m) : null;
  const eighth = (set - rise) / 8;
  const weekday = (((day + 4) % 7) + 7) % 7;
  const period = (n) => [rise + (n - 1) * eighth, rise + n * eighth];
  const night = (nextRise - set) / 15;
  const noon = (rise + set) / 2;
  const { rise: moonrise, set: moonset } = moonTimes(day);

  return {
    sunrise: rise,
    sunset: set,
    moonrise,
    moonset,
    angle,
    tithi: named(parts(elongation, 12, rise, nextRise), tithiName),
    nakshatra: named(parts(moonSign, 40 / 3, rise, nextRise), (i) => NAKSHATRAS[i]),
    quarter: Math.floor((moonSign(rise) % (40 / 3)) / (10 / 3)) + 1,
    yoga: named(parts(sunAndMoon, 40 / 3, rise, nextRise), (i) => YOGAS[i]),
    karana: named(parts(elongation, 6, rise, nextRise), karanaName),
    sun: RASHIS[Math.floor(sunSign(rise) / 30)],
    moon: named(parts(moonSign, 30, rise, nextRise), (i) => RASHIS[i]),
    paksha: dark ? { en: "Krishna, the moon shrinks", ne: "कृष्ण" } : { en: "Shukla, the moon grows", ne: "शुक्ल" },
    // In Nepal a lunar month ends at full moon, so its dark half already has the name of the next one.
    month: LUNAR[(amanta + (dark && !leap ? 1 : 0)) % 12],
    amanta: LUNAR[amanta],
    leap,
    sankranti: entry && { at: entry, ...RASHIS[solar.m - 1] },
    season: SEASONS[Math.floor((solar.m % 12) / 2)],
    north: solar.m >= 10 || solar.m <= 3,
    shaka: solar.y - 135,
    kali: solar.y + 3044,
    // Its year begins on the first day of the bright half of Kartik.
    nepalSambat: solar.y - (solar.m >= 7 && (amanta >= 7 || amanta === 0) ? 936 : 937),
    rahu: period(EIGHTHS.rahu[weekday]),
    yama: period(EIGHTHS.yama[weekday]),
    gulika: period(EIGHTHS.gulika[weekday]),
    abhijit: [noon - (set - rise) / 30, noon + (set - rise) / 30],
    brahma: [rise - 2 * night, rise - night],
  };
}

/* ------------------------------------------------------------------ */
/* Festivals                                                           */
/* ------------------------------------------------------------------ */

const at = (day, hour) => day - EPOCH - 0.5 - NEPAL_TIME + hour / 24;

/**
 * The day of a festival from its tithi, as NepalPublicHolidays in django-npdt.
 * `first` is the 1st of the BS month that begins in its lunar month. The festival is on the day on which
 * the tithi (1 to 30) is there at the given hour. A short tithi can miss that hour: then the day on which it begins.
 */
export function festivalDay(first, number, hour) {
  const morning = at(first, 8);
  const newMoon = when(elongation, 0, morning - elongation(morning) / SPEED.get(elongation));
  const begins = when(elongation, (number - 1) * 12, newMoon + ((number - 1) * 29.530588853) / 30);
  const ends = when(elongation, (number % 30) * 12, begins + 0.984);
  const day = Math.floor(begins + 0.5 + NEPAL_TIME) + EPOCH;
  return [day - 1, day, day + 1].find((x) => begins <= at(x, hour) && at(x, hour) < ends) ?? day;
}
