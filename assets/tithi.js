/**
 * The tithi at sunrise in Kathmandu, which is the one a printed calendar gives for a day.
 * Longitudes of the sun and the moon after Jean Meeus, Astronomical Algorithms, chapters 25 and 47.
 */
const LATITUDE = 27.7172;
const LONGITUDE = 85.324;
const sin = (x) => Math.sin((x * Math.PI) / 180);
const cos = (x) => Math.cos((x * Math.PI) / 180);

// D, M, M', F and the size in millionths of a degree
const MOON = [
  [0, 0, 1, 0, 6288774], [2, 0, -1, 0, 1274027], [2, 0, 0, 0, 658314], [0, 0, 2, 0, 213618], [0, 1, 0, 0, -185116],
  [0, 0, 0, 2, -114332], [2, 0, -2, 0, 58793], [2, -1, -1, 0, 57066], [2, 0, 1, 0, 53322], [2, -1, 0, 0, 45758],
  [0, 1, -1, 0, -40923], [1, 0, 0, 0, -34720], [0, 1, 1, 0, -30383], [2, 0, 0, -2, 15327], [0, 0, 1, 2, -12528],
  [0, 0, 1, -2, 10980], [4, 0, -1, 0, 10675], [0, 0, 3, 0, 10034], [4, 0, -2, 0, 8548], [2, 1, -1, 0, -7888],
  [2, 1, 0, 0, -6766], [1, 0, -1, 0, -5163], [1, 1, 0, 0, 4987], [2, -1, 1, 0, 4036],
];

const sunCentre = (T, M) => (1.914602 - 0.004817 * T) * sin(M) + 0.019993 * sin(2 * M) + 0.000289 * sin(3 * M);

/** Degrees from the sun to the moon. `t` is in days from noon UTC on 1 January 2000. */
function elongation(t) {
  const T = (t + 70 / 86400) / 36525;
  const D = 297.8501921 + 445267.1114034 * T;
  const M = 357.5291092 + 35999.0502909 * T;
  const N = 134.9633964 + 477198.8675055 * T;
  const F = 93.272095 + 483202.0175233 * T;
  let moon = 218.3164477 + 481267.88123421 * T;
  for (const [d, m, n, f, size] of MOON) moon += (size / 1e6) * (m ? 1 - 0.002516 * T : 1) * sin(d * D + m * M + n * N + f * F);
  const sun = 280.46646 + 36000.76983 * T + sunCentre(T, M) - 0.00569;
  return (((moon - sun) % 360) + 360) % 360;
}

/** Sunrise and sunset in Kathmandu, in days from noon UTC on 1 January 2000. `n` is the whole number of days to the date. */
function sunTimes(n) {
  const noon = n - LONGITUDE / 360;
  const T = noon / 36525;
  const M = 357.5291092 + 35999.0502909 * T;
  const sun = 280.46646 + 36000.76983 * T + sunCentre(T, M);
  const transit = noon + 0.0053 * sin(M) - 0.0069 * sin(2 * sun);
  const declination = Math.asin(sin(sun) * sin(23.439));
  const angle = Math.acos((sin(-0.833) - sin(LATITUDE) * Math.sin(declination)) / (cos(LATITUDE) * Math.cos(declination)));
  return [transit - angle / (2 * Math.PI), transit + angle / (2 * Math.PI)];
}

const ENGLISH = ["Pratipada", "Dwitiya", "Tritiya", "Chaturthi", "Panchami", "Shashthi", "Saptami", "Ashtami", "Navami", "Dashami", "Ekadashi", "Dwadashi", "Trayodashi", "Chaturdashi"];
const NEPALI = ["प्रतिपदा", "द्वितीया", "तृतीया", "चतुर्थी", "पञ्चमी", "षष्ठी", "सप्तमी", "अष्टमी", "नवमी", "दशमी", "एकादशी", "द्वादशी", "त्रयोदशी", "चतुर्दशी"];

/** The whole number of days from 1 January 2000. */
const daysTo = (year, month, day) => Math.round((Date.UTC(year, month - 1, day) - Date.UTC(2000, 0, 1)) / 86400000);

// The browser knows that the clocks of Nepal were 15 minutes behind those of today until 1986.
const CLOCK = new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Kathmandu", hour: "numeric", minute: "2-digit" });

/** Sunrise and sunset in Kathmandu by the clock of that day, to the nearest minute, for an AD date: ["6:54 AM", "5:19 PM"]. */
export function sun(year, month, day) {
  return sunTimes(daysTo(year, month, day)).map((t) => CLOCK.format(Date.UTC(2000, 0, 1, 12) + t * 86400000 + 30000));
}

const DATE = new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Kathmandu", day: "numeric" });

/** The moon at sunrise of an AD date: degrees from the sun, and when the tithi ends. */
export function moon(year, month, day) {
  const [sunrise] = sunTimes(daysTo(year, month, day));
  const angle = elongation(sunrise);
  // A tithi lasts 19 to 27 hours. Halve the time in which it ends until that is a few seconds.
  const left = 12 - (angle % 12);
  let [a, b] = [0, 1.2];
  while (b - a > 1e-4) {
    const half = (a + b) / 2;
    if ((elongation(sunrise + half) - angle + 360) % 360 < left) a = half;
    else b = half;
  }
  const end = Date.UTC(2000, 0, 1, 12) + (sunrise + b) * 86400000 + 30000;
  return { angle, until: CLOCK.format(end), nextDay: Number(DATE.format(end)) !== day };
}

/** { en: "Krishna Navami", ne: "नवमी" } for an AD date. */
export function tithi(year, month, day) {
  const [sunrise] = sunTimes(daysTo(year, month, day));
  const index = Math.floor(elongation(sunrise) / 12);
  const k = index % 15;
  if (k === 14) return index === 14 ? { en: "Purnima", ne: "पूर्णिमा" } : { en: "Aunsi", ne: "औंसी" };
  return { en: `${index < 15 ? "Shukla" : "Krishna"} ${ENGLISH[k]}`, ne: NEPALI[k] };
}
