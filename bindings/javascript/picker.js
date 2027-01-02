/**
 * npdatetime date picker: one date, a date range or a fiscal period, in BS or AD.
 *
 * The original <input> stays in the form and always holds the ISO date in the
 * field's own calendar (`mode`), so servers see the same value whatever the
 * screen shows. The person using the field reads and types in a second input.
 */

/* ------------------------------------------------------------------ */
/* Calendar maths                                                      */
/* Every date is a whole day number (days since 1970-01-01), so there  */
/* are no time zone or daylight-saving errors.                         */
/* ------------------------------------------------------------------ */

const DAY_MS = 864e5;
const FIRST_BS_YEAR = 1975;

// Month lengths for BS 1975 to 2100, from data/calendar_bs.csv.
// One group per year, one digit per month: 9 = 29, 0 = 30, 1 = 31, 2 = 32 days.
const BUILT_IN_MONTHS = (
  "112210090900 121210009901 021210009091 112111090900 112210090900 121210009901 111211900900 112111090900 " +
  "112210090900 121210009901 111211900900 112111090900 121210090900 121210009901 111211900900 112111090900 " +
  "121210009900 121210009091 112111090900 112111090900 121210009900 121210009091 112111090900 112111090900 " +
  "121210009901 021210009091 112111090900 112210090900 121210009901 021210009091 112111090900 112210090900 " +
  "121210009901 111211900991 112111090900 112210090900 121210009901 111211900900 112111090900 112210090900 " +
  "121210009901 111211900900 112111090900 121210090900 121210009091 111211090900 112111090900 121210009900 " +
  "121210009091 111211090900 112111090900 121210009901 021210009091 112111090900 112120090900 121210009901 " +
  "021210009091 112111090900 112210090900 121210009901 021211900991 112111090900 112210090900 121210009901 " +
  "111211900900 112111090900 112210090900 121210009901 111211900900 112111090900 121210090900 121210009901 " +
  "111211090900 112111090900 121210009900 121210009091 111211090900 112111090900 121210009900 121210009091 " +
  "112111090900 112120090900 121210009901 021210009091 112111090900 112210090900 121210009901 111211909091 " +
  "112111090900 112210090900 121210009901 111211900991 112111090900 112210090900 121210009901 111211900900 " +
  "112111090900 121210090900 121210009901 111211090900 112111090900 121210009900 121210009091 111211090900 " +
  "112111090900 121210009900 121210009091 112111090900 112111090900 112110009000 121201009000 021210009000 " +
  "112111090000 012201009000 021210009000 021210009000 112111009000 012210009000 021210009000 112110009000 " +
  "112111090000 012210090900 121210009000 112111909091 112111099000 121201090900"
)
  .split(" ")
  .map((year) => [...year].map((code) => ({ 9: 29, 0: 30, 1: 31, 2: 32 })[code]));

// The last BS year whose calendar Nepal has published. Raised once a year: see "The yearly calendar update" in CONTRIBUTING.md.
const CONFIRMED_YEAR = 2083;
const LAST_BS_YEAR = FIRST_BS_YEAR + BUILT_IN_MONTHS.length - 1;

const adSerial = (y, m, d) => Math.round(Date.UTC(y, m - 1, d) / DAY_MS);

/** Serial of 1 Baisakh for every BS year, plus the day after the last one. */
function yearStarts(table) {
  const starts = [adSerial(1918, 4, 13)];
  table.forEach((months, i) => starts.push(starts[i] + months.reduce((a, b) => a + b, 0)));
  return starts;
}

// The calendar in use. useYears() puts corrected years over the built-in ones.
let BS_MONTHS = BUILT_IN_MONTHS;
let BS_YEAR_START = yearStarts(BS_MONTHS);

const FIRST = BS_YEAR_START[0];
const LAST = BS_YEAR_START[BS_MONTHS.length] - 1;

/**
 * Use {year: [12 month lengths]} over the built-in calendar, or throw and change
 * nothing. Same rules as Calendar::with_years in the Rust library: days gained or
 * lost must be made up for within the years given, or every later date would move.
 */
function useYears(years) {
  const table = [...BUILT_IN_MONTHS];
  for (const [year, months] of Object.entries(years)) {
    const fits = Array.isArray(months) && months.length === 12 && months.every((d) => [29, 30, 31, 32].includes(d));
    if (!fits || !table[year - FIRST_BS_YEAR]) {
      throw new Error(`Calendar data: ${year} must be a year from ${FIRST_BS_YEAR} to ${LAST_BS_YEAR} with 12 months of 29 to 32 days`);
    }
    table[year - FIRST_BS_YEAR] = months;
  }
  const starts = yearStarts(table);
  const usual = yearStarts(BUILT_IN_MONTHS);
  const moved = starts.findIndex((start, i) => start !== usual[i] && !(i + FIRST_BS_YEAR in years));
  if (moved !== -1) {
    throw new Error(`Calendar data: dates from ${moved + FIRST_BS_YEAR} on would move; correct ${moved + FIRST_BS_YEAR} in the same data`);
  }
  BS_MONTHS = table;
  BS_YEAR_START = starts;
}

const CALENDARS = {
  BS: {
    min: FIRST_BS_YEAR,
    max: LAST_BS_YEAR,
    len: (y, m) => BS_MONTHS[y - FIRST_BS_YEAR]?.[m - 1] || 0,
    serial(y, m, d) {
      let days = BS_YEAR_START[y - FIRST_BS_YEAR];
      for (let i = 0; i < m - 1; i++) days += BS_MONTHS[y - FIRST_BS_YEAR][i];
      return days + d - 1;
    },
    parts(serial) {
      let year = Math.min(BS_MONTHS.length - 1, Math.floor((serial - FIRST) / 365));
      while (BS_YEAR_START[year] > serial) year--;
      let day = serial - BS_YEAR_START[year];
      let month = 0;
      while (day >= BS_MONTHS[year][month]) day -= BS_MONTHS[year][month++];
      return { y: year + FIRST_BS_YEAR, m: month + 1, d: day + 1 };
    },
  },
  AD: {
    min: 1919,
    max: 2043,
    len: (y, m) => new Date(Date.UTC(y, m, 0)).getUTCDate(),
    serial: adSerial,
    parts(serial) {
      const date = new Date(serial * DAY_MS);
      return { y: date.getUTCFullYear(), m: date.getUTCMonth() + 1, d: date.getUTCDate() };
    },
  },
};

const other = (c) => (c === "BS" ? "AD" : "BS");
const weekday = (serial) => (((serial + 4) % 7) + 7) % 7; // 0 = Sunday
const clamp = (serial) => Math.max(FIRST, Math.min(LAST, serial));
const two = (v) => String(v).padStart(2, "0");

const iso = (serial, c) => {
  const p = CALENDARS[c].parts(serial);
  return `${p.y}-${two(p.m)}-${two(p.d)}`;
};

/** The day `n` months away, on the last day of the month when the day does not exist. */
const addMonths = (serial, n, c) => {
  const p = CALENDARS[c].parts(serial);
  const k = p.y * 12 + p.m - 1 + n;
  const y = Math.floor(k / 12);
  const m = (k % 12) + 1;
  if (y < CALENDARS[c].min || y > CALENDARS[c].max) return serial;
  return clamp(CALENDARS[c].serial(y, m, Math.min(p.d, CALENDARS[c].len(y, m))));
};

/** The serial of a date that really exists, else null. Nothing is rolled forward. */
function exact(y, m, d, c) {
  const C = CALENDARS[c];
  // min and max are whole years; the calendar also has a part of AD 1918 and 2044
  const part = c === "AD" ? 1 : 0;
  if (!(y >= C.min - part && y <= C.max + part && m > 0 && m < 13 && d > 0 && d <= C.len(y, m))) return null;
  const serial = C.serial(y, m, d);
  return serial >= FIRST && serial <= LAST ? serial : null;
}

/**
 * Serial of a "YYYY-MM-DD" string. `first` is the calendar it is read in; the
 * other one is used only when the date does not exist there (2083 is never AD).
 * "BS:2083-01-01" and "AD:2026-04-14" name the calendar outright.
 */
function toSerial(text, first) {
  const hit = /^(?:(BS|AD):)?(\d{4})-(\d{1,2})-(\d{1,2})/i.exec(String(text ?? "").trim());
  if (!hit) return null;
  const [y, m, d] = hit.slice(2).map(Number);
  if (hit[1]) return exact(y, m, d, hit[1].toUpperCase());
  return exact(y, m, d, first) ?? exact(y, m, d, other(first));
}

/**
 * As toSerial, for lists such as holidays that may come in either calendar.
 * BS and AD years are 57 apart, so a reading within ten years of today wins
 * when the first reading is nowhere near it.
 */
function nearSerial(text, first, today) {
  const near = (s) => s !== null && Math.abs(s - today) < 3653;
  const s = toSerial(text, first);
  if (near(s) || /^(BS|AD):/i.test(text)) return s;
  const alternative = toSerial(`${other(first)}:${text}`, first);
  return near(alternative) ? alternative : s;
}

/* Fiscal year: 1 Shrawan to the end of Ashadh. */
const fiscalYear = (serial) => {
  const p = CALENDARS.BS.parts(serial);
  return p.m >= 4 ? p.y : p.y - 1;
};
const fiscalQuarter = (serial) => Math.floor(((CALENDARS.BS.parts(serial).m + 8) % 12) / 3) + 1;
/** [first day, last day, BS month] of month `i` (0 = Shrawan) of a fiscal year. */
const fiscalMonth = (y, i) => {
  const m = ((i + 3) % 12) + 1;
  const year = i < 9 ? y : y + 1;
  const start = CALENDARS.BS.serial(year, m, 1);
  return [start, start + CALENDARS.BS.len(year, m) - 1, m];
};
const fiscalQuarterDays = (y, q) => [fiscalMonth(y, q * 3)[0], fiscalMonth(y, q * 3 + 2)[1]];

/* ------------------------------------------------------------------ */
/* Words                                                               */
/* ------------------------------------------------------------------ */

const words = (text) => text.split(" ");

const MONTHS = {
  en: {
    BS: words("Baisakh Jestha Ashadh Shrawan Bhadra Asoj Kartik Mangsir Poush Magh Falgun Chaitra"),
    AD: words("Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec"),
  },
  np: {
    BS: words("वैशाख जेठ असार साउन भदौ असोज कात्तिक मंसिर पुस माघ फागुन चैत"),
    AD: words("जनवरी फेब्रुअरी मार्च अप्रिल मे जुन जुलाई अगस्ट सेप्टेम्बर अक्टोबर नोभेम्बर डिसेम्बर"),
  },
};
const MONTHS_FULL = {
  en: words("January February March April May June July August September October November December"),
  np: MONTHS.np.AD,
};
// Short Nepali names are written out: cutting Devanagari by letters breaks syllables.
const MONTHS_SHORT_NP = {
  BS: words("वै जे अ सा भ असो का मं पु मा फा चै"),
  AD: words("जन फेब मार्च अप्रि मे जुन जुला अग सेप अक्टो नोभे डिसे"),
};
const WEEKDAYS = {
  en: words("Sunday Monday Tuesday Wednesday Thursday Friday Saturday"),
  np: words("आइतबार सोमबार मंगलबार बुधबार बिहीबार शुक्रबार शनिबार"),
};
const WEEKDAYS_SHORT = {
  en: words("Sun Mon Tue Wed Thu Fri Sat"),
  np: words("आइत सोम मंगल बुध बिही शुक्र शनि"),
};

// Every spelling accepted when typing a month.
const MONTH_SPELLINGS = {
  AD: [
    "jan january जन जनवरी",
    "feb february फेब फेब्रुअरी फेब्रुवरी",
    "mar march मार्च",
    "apr april अप्रिल",
    "may मे मई",
    "jun june जुन जून",
    "jul july जुलाई",
    "aug august अग अगस्ट अगस्त",
    "sep sept september सेप सेप्टेम्बर सितम्बर",
    "oct october अक्टो अक्टोबर अक्टुबर",
    "nov november नोभे नोभेम्बर नवम्बर",
    "dec december डिसे डिसेम्बर दिसम्बर",
  ],
  BS: [
    "baisakh baishakh vaisakh vaishakh वैशाख बैशाख बैसाख वैसाख",
    "jestha jeth jyestha जेठ जेष्ठ ज्येष्ठ",
    "ashadh asadh asar ashar ashad असार आषाढ अषाढ",
    "shrawan shravan srawan sawan saun साउन श्रावण",
    "bhadra bhadau भदौ भाद्र",
    "asoj ashoj ashwin aswin असोज आश्विन",
    "kartik karthik kattik कात्तिक कार्तिक",
    "mangsir mangshir marga मंसिर मङ्सिर मार्ग",
    "poush paush push pus पुस पुष पौष पूस",
    "magh माघ",
    "falgun phalgun fagun phagun फागुन फाल्गुन फाल्गुण",
    "chaitra chait चैत चैत्र",
  ],
};
const SPELLINGS = ["AD", "BS"].flatMap((c) =>
  MONTH_SPELLINGS[c].flatMap((line, i) =>
    words(line).map((w) => ({ w: w.normalize("NFC"), c, m: i + 1 })),
  ),
);

/** A month from its name, or from three or more letters that fit only one month. */
function monthOf(word) {
  const whole = SPELLINGS.find((x) => x.w === word);
  if (whole) return whole;
  if (word.length < 3) return null;
  const hits = SPELLINGS.filter((x) => x.w.startsWith(word));
  return new Set(hits.map((x) => x.c + x.m)).size === 1 ? hits[0] : null;
}

const NEPALI = {
  Today: "आज",
  Clear: "हटाउनुहोस्",
  Cancel: "रद्द गर्नुहोस्",
  Apply: "लागू गर्नुहोस्",
  Done: "भयो",
  Time: "समय",
  "This month": "यो महिना",
  "Last month": "गत महिना",
  "This quarter": "यो त्रैमास",
  "Last quarter": "गत त्रैमास",
  "This fiscal year": "यो आ.व.",
  "Last fiscal year": "गत आ.व.",
  "Fiscal year to date": "आ.व. सुरुदेखि आजसम्म",
  "Last 30 days": "पछिल्लो ३० दिन",
  "Whole year": "पूरा वर्ष",
  "Go to year": "वर्षमा जानुहोस्",
  FY: "आ.व.",
  days: "दिन",
  "Weekly off": "साप्ताहिक बिदा",
  "Choose a start date": "सुरु मिति छान्नुहोस्",
  "Now choose the end date": "अब अन्तिम मिति छान्नुहोस्",
};

const latinDigits = (text) => String(text).replace(/[०-९]/g, (d) => "०१२३४५६७८९".indexOf(d));
const nepaliDigits = (text) => String(text).replace(/\d/g, (d) => "०१२३४५६७८९"[d]);
const escapeHtml = (text) =>
  String(text).replace(
    /[&<>"']/g,
    (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch],
  );

/**
 * Everything that depends on language, digits, display format and today:
 * writing dates out and reading typed ones.
 */
export function createText({ language = "en", digits = "auto", format = "long", today }) {
  const lang = language === "en" ? "en" : "np";
  const L = (en, np) => (lang === "np" ? np : en);
  const t = (key) => (lang === "np" && NEPALI[key]) || key;
  const n = (v) => (lang === "np" && digits === "auto" ? nepaliDigits(v) : String(v));

  const dayFirst = /%-?d.*%-?m/.test(format);
  const monthFirst = /^[^%]*%-?m.*%-?d/.test(format);

  /** House style: Poush 16, 2083 and Dec 31, 2026. */
  const long = (serial, c) => {
    const p = CALENDARS[c].parts(serial);
    return n(`${MONTHS[lang][c][p.m - 1]} ${p.d}, ${p.y}`);
  };
  const shortMonth = (c, m) =>
    lang === "en" ? MONTHS.en[c][m - 1].slice(0, 3) : MONTHS_SHORT_NP[c][m - 1];

  /** The text placed in the field. `format` is "long" or a strftime pattern. */
  const show = (serial, c) => {
    if (format === "long") return long(serial, c);
    const p = CALENDARS[c].parts(serial);
    const w = weekday(serial);
    const part = {
      "%Y": () => p.y,
      "%y": () => two(p.y % 100),
      "%m": () => two(p.m),
      "%-m": () => p.m,
      "%d": () => two(p.d),
      "%-d": () => p.d,
      "%B": () => (c === "AD" ? MONTHS_FULL[lang] : MONTHS[lang].BS)[p.m - 1],
      "%b": () => MONTHS[lang][c][p.m - 1],
      "%A": () => WEEKDAYS[lang][w],
      "%a": () => WEEKDAYS_SHORT[lang][w],
      "%%": () => "%",
    };
    return n(format.replace(/%-?[A-Za-z%]/g, (code) => (part[code] ? part[code]() : code)));
  };

  const fiscalYearName = (y, asAd = false) => {
    const from = asAd ? y - 57 : y;
    return `${t("FY")} ${n(`${from}/${two((from + 1) % 100)}`)}`;
  };
  const quarterName = (q, short = false) =>
    lang === "en" ? `Q${q}` : `${short ? "त्रै." : "त्रैमास"} ${n(q)}`;

  const outside = () => ({
    err: L("That is outside the supported years.", "यो मिति समर्थित वर्षभन्दा बाहिर छ।"),
  });
  const reading = (parts, c) => {
    const s = parts && exact(...parts, c);
    return s === null || s === undefined || s === false ? null : { s, c };
  };

  /**
   * Read a typed date in any common form, English or Nepali.
   *
   * Returns {} for empty text, {err, alt} when it cannot be used, or
   * {s, c, maybe, swap}: `maybe` is the same numbers in the other calendar and
   * `swap` the same numbers with day and month exchanged.
   */
  function parse(raw, calendar, { base = today, known = false, only = null } = {}) {
    let c = calendar;
    let v = latinDigits(raw.normalize("NFC").trim().toLowerCase()).replace(/[\u2010-\u2015]/g, "-");
    if (!v) return {};

    const examples = only
      ? L(` or ${iso(today, c)}`, ` वा ${long(today, c)}`)
      : L(`, ${long(today, other(c))} or ${iso(today, c)}`, `, ${long(today, c)} वा ${long(today, other(c))}`);
    const bad = {
      err: L(
        `Date not recognised. Try ${long(today, c)}${examples}.`,
        `मिति बुझिएन। ${n(iso(today, c))}${examples} जस्तै लेख्नुहोस्।`,
      ),
    };

    const day = { t: 0, today: 0, आज: 0, yesterday: -1, हिजो: -1, tomorrow: 1, भोलि: 1 };
    if (Object.hasOwn(day, v)) return { s: today + day[v] };

    // +90, -7, +3m, t+1y
    const step = /^(t)?\s*([+-])\s*(\d{1,5})\s*(d|m|y)?$/.exec(v);
    if (step) {
      const from = step[1] ? today : base;
      const k = Number(step[2] + step[3]);
      const months = { m: 1, y: 12 }[step[4]];
      const s = months ? addMonths(from, k * months, c) : from + k;
      return s >= FIRST && s <= LAST && (s !== from || !k) ? { s } : outside();
    }

    let said = null; // the calendar named in the text: "BS", "वि.सं.", "AD", "ई.सं."
    v = v
      .replace(/(\d)[t\s]+\d{1,2}:\d{2}.*$/, "$1") // a pasted timestamp
      .replace(/(वि|बि)\s*\.?\s*सं\s*\.?|\bb\.?s\b\.?/g, () => ((said = "BS"), " "))
      .replace(/(ई|इ)\s*\.?\s*सं\s*\.?|\ba\.?d\b\.?/g, () => ((said = "AD"), " "))
      .replace(/(\d)(st|nd|rd|th)\b/g, "$1")
      .replace(/गते|साल/g, " ");
    if (/[^\da-z\u0900-\u097f\s\-/.,']/.test(v)) return bad;

    const dayNames = [...WEEKDAYS.en, ...WEEKDAYS_SHORT.en, ...WEEKDAYS.np, ...WEEKDAYS_SHORT.np].map((x) =>
      x.toLowerCase(),
    );
    const tokens = (v.match(/\d+|[a-z]+|[\u0900-\u097f]+/g) || []).filter(
      (x) => x !== "of" && !dayNames.includes(x),
    );
    const names = tokens.filter((x) => !/^\d/.test(x));
    const nums = tokens.filter((x) => /^\d/.test(x));
    let y;
    let m;
    let d;
    let swap = null;

    if (names.length === 1) {
      const month = monthOf(names[0]);
      if (!month || !nums.length || nums.length > 2) return bad;
      if (said && said !== month.c) {
        return {
          err: L(
            `${MONTHS.en[month.c][month.m - 1]} is a ${month.c} month, not ${said}.`,
            `${MONTHS.np[month.c][month.m - 1]} ${month.c} को महिना हो, ${said} को होइन।`,
          ),
        };
      }
      c = month.c;
      m = month.m;
      let [a, b] = nums;
      if (a.length === 4) [a, b] = [b, a]; // 2027 Jan 1
      if (!a || a.length > 2 || (b && b.length !== 4 && b.length !== 2)) return bad;
      const thisYear = CALENDARS[c].parts(today).y;
      d = Number(a);
      y = b ? Number(b) : thisYear;
      if (b?.length === 2) {
        y += 2000;
        if (y > CALENDARS[c].max || (known && y > thisYear)) y -= 100;
      }
    } else if (!names.length) {
      if (said) c = said;
      const now = CALENDARS[c].parts(today);
      const sizes = nums.map((x) => x.length);
      if (nums.length === 1 && sizes[0] === 8) {
        [y, m, d] = [nums[0].slice(0, 4), nums[0].slice(4, 6), nums[0].slice(6)].map(Number);
      } else if (nums.length === 1 && sizes[0] < 3) {
        [y, m, d] = [now.y, now.m, Number(nums[0])];
      } else if (nums.length === 2 && sizes.every((x) => x < 3)) {
        [y, m, d] = [now.y, Number(nums[0]), Number(nums[1])];
      } else if (nums.length === 3) {
        if (sizes[0] === 4 && sizes[1] < 3 && sizes[2] < 3) {
          [y, m, d] = nums.map(Number);
        } else if (sizes[2] === 4 && sizes[0] < 3 && sizes[1] < 3) {
          [d, m, y] = nums.map(Number);
          if (monthFirst) [d, m] = [m, d];
          if (m > 12 && d <= 12) [d, m] = [m, d];
          else if (d <= 12 && d !== m) swap = [y, d, m];
        } else if (sizes.every((x) => x < 3)) {
          return { err: L("Write the year with four digits.", "वर्ष चार अङ्कमा लेख्नुहोस्।") };
        } else return bad;
      } else return bad;

      // 2027 in a BS field is nearly always AD, and 2083 in an AD field can only be BS.
      const o = other(c);
      const alternative = !said && nums.join("").length > 4 ? reading([y, m, d], o) : null;
      if (alternative) {
        const here = reading([y, m, d], c);
        const near = Math.abs(y - CALENDARS[o].parts(today).y) <= 10;
        if (!here || (near && !known)) return { ...alternative, maybe: here, swap: reading(swap, o) };
        if (near || known) return { ...here, maybe: alternative, swap: reading(swap, c) };
      }
    } else return bad;

    const C = CALENDARS[c];
    if (y < C.min || y > C.max) {
      return {
        err: L(
          `Year ${y} is outside ${C.min} to ${C.max} ${c}.`,
          `वर्ष ${n(y)} ${n(C.min)} देखि ${n(C.max)} ${c} भन्दा बाहिर छ।`,
        ),
      };
    }
    if (m < 1 || m > 12) {
      return { err: L(`There is no month ${m}. Use 1 to 12.`, `महिना ${n(m)} हुँदैन। १ देखि १२ लेख्नुहोस्।`) };
    }
    const len = C.len(y, m);
    if (d < 1 || d > len) {
      return {
        err: L(
          `${MONTHS.en[c][m - 1]} ${y} has ${len} days.`,
          `${MONTHS.np[c][m - 1]} ${n(y)} मा ${n(len)} दिन मात्र छन्।`,
        ),
        alt: { s: clamp(C.serial(y, m, len)), c },
      };
    }
    const s = exact(y, m, d, c);
    return s === null ? outside() : { s, c, swap: reading(swap, c) };
  }

  return { lang, L, t, n, long, show, shortMonth, fiscalYearName, quarterName, parse, dayFirst };
}

/* ------------------------------------------------------------------ */
/* Colours                                                             */
/* ------------------------------------------------------------------ */

const BRAND = "#1f5671";
const HOLIDAY = "#a92b1d";
// Colour themes of earlier releases.
const NAMED_THEMES = { purple: "#573a8c", green: "#1d6b45", orange: "#a14a0b", red: "#a32020" };

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const mix = (a, b, k) =>
  "#" +
  rgb(a)
    .map((v, i) =>
      Math.round(v + (rgb(b)[i] - v) * k)
        .toString(16)
        .padStart(2, "0"),
    )
    .join("");
const luminance = (hex) => {
  const [r, g, b] = rgb(hex).map((v) => {
    const x = v / 255;
    return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a, b) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((p, q) => q - p);
  return (hi + 0.05) / (lo + 0.05);
};
/** Move a colour toward `to` only as far as it needs to read at 4.5:1 on every background. */
const readable = (color, to, ...backgrounds) => {
  for (let k = 0; k <= 1; k += 0.02) {
    const x = mix(color, to, k);
    if (backgrounds.every((b) => contrast(x, b) >= 4.5)) return x;
  }
  return to;
};

/** Accent, range and holiday colours for a brand, readable in light and dark. */
export function palette(brand, holiday, dark) {
  const surface = dark ? "#18242a" : "#ffffff";
  const muted = dark ? "#a3b3bb" : "#56666e";
  const to = dark ? "#ffffff" : "#000000";
  const accent = readable(brand, to, surface);
  let range = surface;
  for (let k = dark ? 0.3 : 0.16; k > 0; k -= 0.01) {
    range = mix(surface, accent, k);
    if (contrast(muted, range) >= 4.5) break;
  }
  const white = contrast("#ffffff", accent) >= contrast("#0c2029", accent);
  return {
    accent,
    "accent-ink": white ? "#ffffff" : "#0c2029",
    range,
    off: readable(holiday, to, surface, range),
  };
}

/** Any CSS colour as #rrggbb, else null. */
function toHex(color) {
  if (/^#[0-9a-f]{6}$/i.test(color || "")) return color;
  if (!color || typeof document === "undefined" || !CSS.supports("color", color)) return null;
  const context = document.createElement("canvas").getContext("2d");
  context.fillStyle = color;
  return /^#[0-9a-f]{6}$/i.test(context.fillStyle) ? context.fillStyle : null;
}

/* ------------------------------------------------------------------ */
/* The picker                                                          */
/* ------------------------------------------------------------------ */

const ICONS = {
  calendar:
    '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2" y="3.5" width="20" height="18.5" rx="2"/><path d="M2 8h20M7.5 1.5v3.5M16.5 1.5v3.5"/><text class="npd-day" x="12" y="19" text-anchor="middle"></text></svg>',
  left: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M12.5 4.5 7 10l5.5 5.5"/></svg>',
  right: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M7.5 4.5 13 10l-5.5 5.5"/></svg>',
};

const DEFAULTS = {
  // what the field is
  kind: "date", // "date", "range" or "period" (fiscal month, quarter or year)
  calendars: "both", // "both", "bs" or "ad"
  displayCalendar: null, // calendar shown first; default: `mode` when given, else BS
  includeTime: false,
  // what it shows
  inputShows: "one",
  dayBoxShows: "one",
  showCalendarSwitch: false,
  headerOrder: "year-month", // or "month-year"
  digits: "auto",
  format: "long",
  showFiscalQuarter: true,
  showHint: true,
  showPlaceholder: true, // an example in an empty field that has no placeholder of its own
  showInputToday: true, // "Today" in an empty field, beside the calendar icon
  weekStart: 0,
  weeklyOff: [0, 6],
  showHolidays: true,
  showNeighbourDays: true,
  showTithi: false,
  showTodayButton: true,
  showClearButton: true,
  // what it accepts
  minDate: null,
  maxDate: null,
  disabledDates: [],
  disabledDays: [],
  disablePastDates: false,
  disableFutureDates: false,
  disableWeekends: false,
  closedPeriods: [], // [{from, to, message}]
  holidayNames: {},
  onDateDisabled: "prevent", // or "warn"
  warnNonWorking: false,
  warnUnconfirmed: false, // say so when the calendar of that BS year is not final yet
  knownDate: false,
  tenorDays: [],
  baseField: null, // id or name of the field that tenors and +90 count from
  // behaviour and look
  closeOnSelect: true,
  position: "auto",
  density: "comfortable",
  themeOptions: {}, // brandColor, holidayColor, corners, selectedDay, monthYearStyle, shadow
  calendarData: null, // corrected BS years, or the address of a JSON file with them; for the whole page
  todayAD: null,
  timezone: null,
  onChange: null,
  onOpen: null,
  onClose: null,
};

const ERROR_MARK = "? "; // put before text the picker refused, so no server takes it for a date
const WIDE = 880;
const nativeValue =
  typeof HTMLInputElement === "undefined"
    ? null
    : Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value");

/** Weekday numbers from [0, 6], "0,6" or "1-5". */
function weekdaySet(value) {
  const days = new Set();
  for (const item of Array.isArray(value) ? value : String(value ?? "").split(",")) {
    const range = /^\s*(\d)\s*-\s*(\d)\s*$/.exec(item);
    if (range) for (let i = Number(range[1]); i <= Number(range[2]); i++) days.add(i);
    else if (String(item).trim() !== "" && !Number.isNaN(Number(item))) days.add(Number(item));
  }
  return days;
}

/** The date object handed to callbacks. */
function dateObject(serial) {
  if (serial === null || serial === undefined) return null;
  const { y, m, d } = CALENDARS.BS.parts(serial);
  const write = (pattern, language) => createText({ language, format: pattern, today: serial }).show(serial, "BS");
  return {
    year: y,
    month: m,
    day: d,
    toGregorian() {
      const p = CALENDARS.AD.parts(serial);
      return [p.y, p.m, p.d];
    },
    format: (pattern = "%Y-%m-%d") => write(pattern, "en"),
    formatUnicode: (pattern = "%Y-%m-%d") => write(pattern, "np"),
    toString: () => iso(serial, "BS"),
    free() {}, // earlier releases handed out WASM objects that had to be freed
  };
}

export class NepaliDatePicker {
  static instances = new Map();
  static _released = new WeakSet(); // inputs whose picker was destroyed on purpose
  static _rules = []; // what init() was asked to watch for

  constructor(element, options = {}) {
    const input = typeof element === "string" ? document.querySelector(element) : element;
    if (!input) throw new Error("Invalid element provided to NepaliDatePicker");
    NepaliDatePicker.instances.get(input)?._remove();
    NepaliDatePicker._released.delete(input);

    this.input = input;
    this.id = `npd-${Math.random().toString(36).slice(2, 11)}`;
    this._abort = new AbortController();
    if (options.calendarData) NepaliDatePicker._useCalendarOption(options.calendarData);
    this._configure(options);
    this._build();
    this._bind();
    this._read();
    NepaliDatePicker.instances.set(input, this);
  }

  _configure(options) {
    const input = this.input;
    this._options = options;
    const o = (this.options = { ...DEFAULTS, ...options });
    // A browser date input holds an AD date, whatever its name says.
    const native = input.type === "date" || input.dataset.npdateType === "date";
    if (native) {
      o.minDate ??= input.getAttribute("min");
      o.maxDate ??= input.getAttribute("max");
    }
    // "%Y-%m-%d" written by hand still means ISO; nothing given means the house style
    o.format = input.getAttribute("format") || options.format || "long";
    o.language = (input.dataset.language || options.language || "en").toLowerCase();
    o.theme = input.dataset.theme || options.theme || "auto";
    o.includeTime = o.includeTime || input.dataset.includeTime === "true";
    if (o.isRange && o.kind === "date") o.kind = "range";

    const mode = native ? null : input.dataset.mode || NepaliDatePicker._detectModeFromElement(input) || options.mode;
    /** The calendar of the submitted value. It never changes. */
    this.inputMode = o.mode = (mode || "AD").toUpperCase() === "BS" ? "BS" : "AD";
    /** "BS" or "AD" when the field shows that calendar alone. */
    this.only = { bs: "BS", ad: "AD" }[String(o.calendars).toLowerCase()] || null;
    const first = String(o.displayCalendar || mode || "BS").toUpperCase();
    this.display = this.only || (first === "AD" ? "AD" : "BS");
    this.typing = this.display;
    this.kind = o.kind;
    this.isRange = o.kind !== "date";
    this.withTime = o.includeTime && !this.isRange;

    this.today = this._today();
    this.text = createText({ ...o, today: this.today });
    this.weeklyOff = weekdaySet(o.weeklyOff);
    this.disabledDays = weekdaySet(o.disabledDays);

    const list = (text) => nearSerial(text, this.inputMode, this.today);
    this.holidays = new Map(Object.entries(o.holidayNames).map(([date, name]) => [list(date), name]));
    this.disabledDates = new Set(o.disabledDates.map(list));
    this.minDate = o.minDate ? toSerial(o.minDate, this.inputMode) : null;
    this.maxDate = o.maxDate ? toSerial(o.maxDate, this.inputMode) : null;
    this.closedPeriods = o.closedPeriods.map((p) => ({
      from: p.from ? toSerial(p.from, this.inputMode) : FIRST,
      to: p.to ? toSerial(p.to, this.inputMode) : LAST,
      message: p.message,
    }));
  }

  _today() {
    const { todayAD, timezone } = this.options;
    const given = todayAD ? toSerial(`AD:${todayAD}`, "AD") : null;
    if (given !== null) return given;
    const now = new Date();
    if (timezone) {
      try {
        // en-CA writes dates as YYYY-MM-DD
        const text = new Intl.DateTimeFormat("en-CA", {
          timeZone: timezone,
          year: "numeric",
          month: "2-digit",
          day: "2-digit",
        }).format(now);
        return toSerial(`AD:${text}`, "AD") ?? LAST;
      } catch {
        // unknown zone name: use the browser's own date
      }
    }
    return clamp(adSerial(now.getFullYear(), now.getMonth() + 1, now.getDate()));
  }

  static _detectModeFromElement(el) {
    // "_bs" or "-bs" as a whole token: date_bs, start-bs, dob_bs_np
    const names = [el.getAttribute("name"), el.id, el.getAttribute("class")].filter(Boolean).join(" ");
    return /[_-]bs(?![a-z0-9])/i.test(names) ? "BS" : null;
  }

  /* ---------------------------------------------------------------- */
  /* Building the field                                                */
  /* ---------------------------------------------------------------- */

  _build() {
    const { input, id } = this;
    const { L } = this.text;

    // A cloned form row brings the parts of the row it was copied from: drop them.
    const stale = input.closest(".npd");
    if (stale && !stale._npd) stale.replaceWith(...stale.querySelectorAll(".npd-source"));
    if (input.type === "date") {
      // It would drop text that is not a date, and the server would see an empty field.
      input.dataset.npdateType = "date";
      input.type = "text";
    }

    const end = this.options.endInput;
    this.endInput = (typeof end === "string" ? document.querySelector(end) : end) || null;
    this.sources = this.endInput ? [input, this.endInput] : [input];

    const labels = [...(input.labels || [])].map((l) => l.textContent.trim().replace(/[\s:*]+$/, ""));
    this.label = input.getAttribute("aria-label") || labels.join(" ") || L("Date", "मिति");
    const label = escapeHtml(this.label);
    const field = (k) => `
      <span class="npd-in${this.isRange ? " stack" : ""}">
        <input type="text" class="npd-text" autocomplete="off" spellcheck="false"
          aria-label="${k ? `${label}, ${L("end date", "अन्तिम मिति")}` : label}" aria-describedby="${id}-also${k} ${id}-echo">
        <span class="npd-also" id="${id}-also${k}"></span>
      </span>`;

    const root = document.createElement("div");
    root.className = "npd";
    root._npd = this;
    root.innerHTML = `
      <div class="npd-wrap"><div class="npd-box${this.isRange ? " pair" : ""}">
        <button type="button" class="npd-cal"></button>${field(0)}
        ${this.isRange ? `<span class="npd-to" aria-hidden="true">–</span>${field(1)}` : ""}
        <button type="button" class="npd-now" tabindex="-1" hidden>${L("Today", "आज")}</button>
        <button type="button" class="npd-open" aria-haspopup="dialog" aria-expanded="false"
          aria-label="${L("Choose from calendar", "पात्रोबाट छान्नुहोस्")}: ${label}">${ICONS.calendar}</button>
      </div></div>
      <div class="npd-echo" id="${id}-echo" aria-live="polite"></div>
      <div class="npd-pop" id="${id}" role="dialog" aria-label="${label}" popover="manual" hidden></div>`;
    input.before(root);
    root.prepend(...this.sources);

    this.root = root;
    this.box = root.querySelector(".npd-box");
    this.picker = root.querySelector(".npd-pop");
    this.echo = root.querySelector(".npd-echo");
    this.openButton = root.querySelector(".npd-open");
    this.calendarButton = root.querySelector(".npd-cal");
    this.todayButton = root.querySelector(".npd-now");
    this.fields = [...root.querySelectorAll(".npd-text")];

    this.sources.forEach((source, k) => {
      source.classList.add("npd-source");
      source._npdTabindex = source.getAttribute("tabindex");
      source.tabIndex = -1;
      source.setAttribute("aria-hidden", "true");
      source.setAttribute("data-npd-id", id);
      const visible = this.fields[k];
      const help = source.getAttribute("aria-describedby");
      if (help) visible.setAttribute("aria-describedby", `${visible.getAttribute("aria-describedby")} ${help}`);
      // Code that sets input.value keeps working: the field follows.
      const picker = this;
      Object.defineProperty(source, "value", {
        configurable: true,
        get() {
          return nativeValue.get.call(this);
        },
        set(v) {
          nativeValue.set.call(this, v);
          picker._read();
        },
      });
    });

    this.isOpen = false;
    this.value = null;
    this.draft = null;
    this.error = null;
    this.jump = null;
    this.viewCalendar = this.display;
    this.syncTheme();
    this._syncState();
    if (this.sources.includes(document.activeElement) || input.autofocus) this.fields[0].focus();
  }

  _bind() {
    const { signal } = this._abort;
    const on = (target, type, fn) => target.addEventListener(type, fn, { signal });

    on(this.openButton, "click", () => this.toggle());
    on(this.calendarButton, "click", () => {
      this.typing = other(this.typing);
      this._refresh();
    });
    on(this.todayButton, "click", () => {
      this._accept(this.today, 0);
      this.fields[0].focus();
    });
    this.fields.forEach((field, k) => {
      on(field, "change", () => this._typed(k));
      on(field, "keydown", (e) => this._fieldKey(e, k));
    });
    on(this.echo, "click", (e) => {
      const fix = e.target.closest("[data-fix]");
      if (!fix) return;
      this._accept(Number(fix.dataset.fix), this.fixing ?? 0);
      this.fields[this.fixing ?? 0].focus();
    });

    // A label or a script that focuses the original input lands on the visible one.
    this.sources.forEach((source, k) => {
      on(source, "focus", () => this.fields[k].focus());
      on(source, "change", (e) => e.detail?.origin !== "datepicker" && this._read());
    });
    // Forms should hear only the original input, which has the name and the ISO value.
    for (const type of ["input", "change"]) {
      on(this.root, type, (e) => !this.sources.includes(e.target) && e.stopPropagation());
    }
    if (this.input.form) on(this.input.form, "reset", () => setTimeout(() => this._read()));

    on(this.root, "focusout", (e) => {
      if (this.isOpen && e.relatedTarget && !this.root.contains(e.relatedTarget)) this.close();
    });
    const pop = this.picker;
    on(pop, "click", (e) => this._click(e));
    on(pop, "keydown", (e) => this._key(e));
    on(pop, "input", (e) => e.target.matches("[data-goto]") && this._goto(e.target));
    on(pop, "change", (e) => e.target.matches("[data-time]") && this._setTime(e.target.value));
    on(pop, "mouseover", (e) => {
      const td = e.target.closest("td[data-s]");
      this._tip(td);
      if (td) this._preview(Number(td.dataset.s));
    });
    on(pop, "mouseleave", () => {
      this._tip();
      this._preview();
    });

    this._attributes = new MutationObserver(() => this._syncState());
    for (const source of this.sources) {
      this._attributes.observe(source, {
        attributes: true,
        attributeFilter: ["disabled", "readonly", "required", "aria-invalid", "hidden", "style"],
      });
    }
  }

  /** Follow disabled, readonly and required on the original input. */
  _syncState() {
    this.sources.forEach((source) => {
      const fields = this.endInput ? [this.fields[this.sources.indexOf(source)]] : this.fields;
      for (const field of fields) {
        field.disabled = source.disabled;
        field.readOnly = source.readOnly;
        field.setAttribute("aria-required", source.required);
        field.setAttribute("aria-invalid", !!this.error || source.getAttribute("aria-invalid") === "true");
      }
    });
    // A page script that hides the original input hides the field.
    this.root.style.display = this.input.hidden || this.input.style.display === "none" ? "none" : "";
    const locked = this.input.disabled || this.input.readOnly;
    this.openButton.disabled = locked;
    this.root.classList.toggle("npd-locked", locked);
    this._drawToday();
    if (locked) this.close();
  }

  /* ---------------------------------------------------------------- */
  /* Value                                                             */
  /* ---------------------------------------------------------------- */

  /** Take the value held by the original input(s). */
  _read() {
    const raw = this.sources.map((s) => nativeValue.get.call(s).trim());
    const texts = this.isRange && !this.endInput ? raw[0].split(" to ") : raw;
    if (this.withTime) this.time = /[T ](\d{2}:\d{2}(?::\d{2})?)/.exec(texts[0])?.[1] || null;
    const days = texts.map((text) => (/^\d{4}-\d{1,2}-\d{1,2}(?!\d)/.test(text) ? toSerial(text, this.inputMode) : null));
    this._setError(null);
    if (this.isRange) this.value = days[0] === null ? null : [days[0], days[1] ?? null];
    else this.value = days[0];
    this.draft = this.value;
    this._refresh();
    // Text the server sent back as wrong is shown again, with the reason.
    texts.forEach((text, k) => {
      if (!text || days[k] !== null || !this.fields[k]) return;
      this.fields[k].value = text.startsWith(ERROR_MARK) ? text.slice(ERROR_MARK.length) : text;
      this._typed(k, true);
    });
  }

  _iso(serial) {
    const date = iso(serial, this.inputMode);
    return this.withTime ? `${date} ${this.time || this._defaultTime()}` : date;
  }

  _defaultTime() {
    const now = new Date();
    const { defaultHour, defaultMinute } = this.options;
    return `${two(defaultHour ?? now.getHours())}:${two(defaultMinute ?? now.getMinutes())}`;
  }

  /** Put texts into the original input(s) and tell the page, if anything changed. */
  _write(texts) {
    let changed = false;
    this.sources.forEach((source, k) => {
      if (nativeValue.get.call(source) === texts[k]) return;
      changed = true;
      nativeValue.set.call(source, texts[k]);
      for (const type of ["change", "input"]) {
        source.dispatchEvent(new CustomEvent(type, { bubbles: true, detail: { origin: "datepicker" } }));
      }
    });
    return changed;
  }

  /** Write the current value to the original input(s). */
  updateInput() {
    const v = this.value;
    let texts;
    if (!this.isRange) texts = [v === null ? "" : this._iso(v)];
    else {
      const days = [0, 1].map((k) => (v?.[k] === null || v?.[k] === undefined ? "" : this._iso(v[k])));
      texts = this.endInput ? days : [days.filter(Boolean).join(" to ")];
    }
    return this._write(texts);
  }

  _commit(value) {
    if (this.withTime && value !== null && !this.time) this.time = this._defaultTime();
    this.value = value;
    this.draft = value;
    this.jump = null;
    this._setError(null);
    const changed = this.updateInput();
    this._refresh();
    if (changed) this.options.onChange?.(this.selected, this);
  }

  /** Show a value without telling the page. */
  _show(value) {
    this.value = value;
    this.draft = value;
    this._refresh();
  }

  /** What onChange receives: a date object, {start, end}, or null. */
  get selected() {
    if (!this.isRange) return this.selectedDate;
    return this.value ? { start: this.rangeStart, end: this.rangeEnd } : null;
  }
  get selectedDate() {
    return this.isRange ? null : dateObject(this.value);
  }
  get rangeStart() {
    return this.isRange ? dateObject(this.value?.[0]) : null;
  }
  get rangeEnd() {
    return this.isRange ? dateObject(this.value?.[1]) : null;
  }

  /** Set the value from an ISO string in the field's calendar, as code would. */
  setValue(text) {
    nativeValue.set.call(this.input, text ?? "");
    this._read();
  }

  _valueAt(k) {
    return (this.isRange ? this.value?.[k] : this.value) ?? null;
  }

  _textAt(k, c = this.typing) {
    const s = this._valueAt(k);
    if (s === null) return "";
    return this.text.show(s, c) + (this.withTime ? ` ${this.text.n((this.time || "00:00").slice(0, 5))}` : "");
  }

  /** Use a day for field `k`, keeping a range in order. */
  _accept(serial, k) {
    if (!this.isRange) return this._commit(serial);
    const v = [...(this.value || [serial, serial])];
    v[k] = serial;
    v[1 - k] ??= serial;
    if (v[0] > v[1]) v[1 - k] = serial;
    this._commit(v);
  }

  _setError(error) {
    this.error = error;
    this.input.setCustomValidity(error ? error.text : "");
  }

  /* ---------------------------------------------------------------- */
  /* Rules                                                             */
  /* ---------------------------------------------------------------- */

  /** Why a day cannot be chosen, or null. */
  reason(serial) {
    const o = this.options;
    const { L, long, t } = this.text;
    const c = this.display;
    for (const p of this.closedPeriods) {
      if (serial >= p.from && serial <= p.to) return p.message || L("This period is closed", "यो अवधि बन्द छ");
    }
    if (this.minDate !== null && serial < this.minDate) {
      return L(`Must be ${long(this.minDate, c)} or later`, `${long(this.minDate, c)} वा त्यसपछिको हुनुपर्छ`);
    }
    if (this.maxDate !== null && serial > this.maxDate) {
      return L(`Must be ${long(this.maxDate, c)} or earlier`, `${long(this.maxDate, c)} वा त्यसअगाडिको हुनुपर्छ`);
    }
    if (o.disablePastDates && serial < this.today) return L("Past dates cannot be used", "बितेको मिति राख्न मिल्दैन");
    if (o.disableFutureDates && serial > this.today) return L("Future dates cannot be used", "भविष्यको मिति राख्न मिल्दैन");
    if (this.disabledDates.has(serial)) return this.holidays.get(serial) || L("Not available", "उपलब्ध छैन");
    const day = weekday(serial);
    if (o.disableWeekends && this.weeklyOff.has(day)) return t("Weekly off");
    if (this.disabledDays.has(day)) {
      return L(`${WEEKDAYS.en[day]}s are not available`, `${WEEKDAYS.np[day]} उपलब्ध छैन`);
    }
    const base = o.baseField ? this._base() : null;
    if (base !== null && serial <= base) {
      return L(`Must be after ${long(base, c)}`, `${long(base, c)} भन्दा पछिको हुनुपर्छ`);
    }
    return null;
  }

  isDateDisabled(serial) {
    return this.options.onDateDisabled !== "warn" && this.reason(serial) !== null;
  }

  /** Value of the field that tenors count from. */
  _base() {
    const key = this.options.baseField;
    const el = document.getElementById(key) || this.input.form?.elements.namedItem(key);
    const picker = NepaliDatePicker.instances.get(el);
    if (picker) return picker._valueAt(0);
    return el?.value ? toSerial(el.value, this.inputMode) : null;
  }

  /** Holiday name or "Weekly off", or null for a working day. */
  _offReason(serial) {
    return this.holidays.get(serial) || (this.weeklyOff.has(weekday(serial)) ? this.text.t("Weekly off") : null);
  }

  _nextWorkingDay(serial) {
    for (let s = serial; s <= LAST && s < serial + 60; s++) {
      if (!this._offReason(s) && !this.reason(s)) return s;
    }
    return null;
  }

  /* ---------------------------------------------------------------- */
  /* Typing                                                            */
  /* ---------------------------------------------------------------- */

  _fieldKey(e, k) {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      if (this.fields[k].readOnly) return;
      this._typed(k);
      this.open();
    } else if (e.key === "Enter") {
      // The first Enter accepts what was typed; with nothing new, it submits as usual.
      if (this.fields[k].value !== this._textAt(k)) {
        e.preventDefault();
        this._typed(k);
      }
    } else if (e.key === "Escape" && this.isOpen) {
      e.stopPropagation();
      this.close(true);
    }
  }

  /** Accept or refuse the text in field `k`. `silent`: tell nobody, used while loading. */
  _typed(k, silent = false) {
    const { L, long, parse, dayFirst, n } = this.text;
    let raw = this.fields[k].value;
    if (raw === this._textAt(k) && !this.error) return;
    if (!raw.trim()) return this._commit(null);

    const calendar = this.typing;
    this.fixing = k;
    const use = (x) =>
      `<button type="button" data-fix="${x.s}">${L(
        `Use ${long(x.s, x.c)} ${x.c}`,
        `${long(x.s, x.c)} ${x.c} राख्नुहोस्`,
      )}</button>`;
    const allowed = (x) => (x && !this.isDateDisabled(x.s) ? x : null);
    const fail = (message, fix) => {
      this._setError({ k, text: message, html: escapeHtml(message) + (fix ? ` ${use(fix)}` : "") });
      if (!silent) {
        const texts = this.sources.map((s) => nativeValue.get.call(s));
        if (this.endInput) texts[k] = ERROR_MARK + this.fields[k].value;
        else texts[0] = ERROR_MARK + this.fields.map((f) => f.value).join(" to ");
        this._write(texts);
      }
      this._drawEcho();
    };

    let time = null;
    if (this.withTime) {
      const hit = /[T\s]+(\d{1,2}):(\d{2})(?::(\d{2}))?(?:\.\d+)?\s*(am|pm)?$/i.exec(latinDigits(raw).trim());
      if (hit) {
        let hour = Number(hit[1]);
        const half = hit[4]?.toLowerCase();
        if (half && (hour < 1 || hour > 12)) hour = 99;
        else if (half) hour = (hour % 12) + (half === "pm" ? 12 : 0);
        if (hour > 23 || Number(hit[2]) > 59 || Number(hit[3] || 0) > 59) {
          return fail(L(`There is no time ${hit[0].trim()}.`, `${n(hit[0].trim())} समय हुँदैन।`));
        }
        time = `${two(hour)}:${hit[2]}${hit[3] ? `:${hit[3]}` : ""}`;
        raw = latinDigits(raw).trim().slice(0, hit.index);
      }
    }

    const base = (this.options.baseField ? this._base() : null) ?? this._valueAt(k) ?? this.today;
    const r = parse(raw, calendar, { base, known: this.options.knownDate, only: this.only });
    if (r.err) return fail(r.err, allowed(r.alt));
    r.c ||= calendar;

    if (this.only && r.c !== this.only) {
      return fail(
        L(
          `This field takes ${this.only} dates only. ${long(r.s, r.c)} is ${r.c === "AD" ? "an" : "a"} ${r.c} date.`,
          `यहाँ ${this.only} मिति मात्र राख्नुहोस्। ${long(r.s, r.c)} ${r.c} मिति हो।`,
        ),
        allowed({ s: r.s, c: this.only }),
      );
    }

    const alternative = (this.only ? null : allowed(r.maybe)) || (dayFirst ? null : allowed(r.swap));
    const why = this.reason(r.s);
    if (why) {
      this._announceDisabled(r.s, "input");
      if (this.isDateDisabled(r.s)) {
        return fail(`${long(r.s, r.c)} ${r.c}: ${why}${L(".", "।")}`, alternative);
      }
    }
    if (this.isRange) {
      const v = [...(this.value || [r.s, r.s])];
      v[k] = r.s;
      v[1 - k] ??= r.s;
      if (v[0] > v[1]) {
        return fail(L("The end date is before the start date.", "अन्तिम मिति सुरु मितिभन्दा अगाडि छ।"));
      }
      if (silent) return this._show(v);
      this._commit(v);
    } else {
      if (time) this.time = time;
      if (silent) return this._show(r.s);
      this._commit(r.s);
    }
    // Accepted, but the text had a second sensible reading: say which one was used.
    if (alternative) {
      const read = `${long(r.s, r.c)} ${r.c}${this.only ? "" : ` = ${long(r.s, other(r.c))} ${other(r.c)}`}`;
      this.echo.className = "npd-echo warn";
      this.echo.innerHTML = `${L(`Read as ${read}.`, `${read} मानियो।`)} ${use(alternative)}`;
    }
  }

  _announceDisabled(serial, source) {
    this.input.dispatchEvent(
      new CustomEvent("npd:disabled-date", {
        bubbles: true,
        detail: { date: iso(serial, this.inputMode), reason: this.reason(serial), source },
      }),
    );
  }

  /* ---------------------------------------------------------------- */
  /* Drawing the field                                                 */
  /* ---------------------------------------------------------------- */

  _refresh() {
    const { L } = this.text;
    const c = this.typing;
    this.calendarButton.textContent = c;
    this.calendarButton.disabled = !!this.only;
    this.calendarButton.title = this.only ? "" : L(`Switch typing to ${other(c)}`, `${other(c)} मा लेख्नुहोस्`);
    this.calendarButton.setAttribute(
      "aria-label",
      this.only
        ? L(`${c} dates`, `${c} मिति`)
        : L(`Typing in ${c}. Switch to ${other(c)}`, `${c} मा लेख्दै। ${other(c)} मा बदल्नुहोस्`),
    );
    if (!this.error) this.fields.forEach((field, k) => (field.value = this._textAt(k)));
    const both = !this.only && this.options.inputShows === "both";
    this.root.querySelectorAll(".npd-also").forEach((el, k) => {
      const s = this._valueAt(k);
      el.textContent = both && !this.error && s !== null ? `${this.text.show(s, other(c))} ${other(c)}` : "";
    });
    this._drawEmpty();
    this._drawEcho();
    if (this.isOpen) this.render();
  }

  /** What an empty field shows: a placeholder, and Today at the end of the box. */
  _drawEmpty() {
    const { L, show } = this.text;
    const example = show(this.today, this.typing);
    this.fields.forEach((field, k) => {
      const own = this.sources[k]?.placeholder;
      // Two fields share one box, so they say which is which.
      const usual = this.isRange
        ? [L("Start date", "सुरु मिति"), L("End date", "अन्तिम मिति")][k]
        : L(`e.g. ${example}`, `जस्तै ${example}`);
      field.placeholder = own || (this.options.showPlaceholder ? usual : "");
    });
    this._drawToday();
  }

  _drawToday() {
    const o = this.options;
    // The calendar icon is today's sheet, in the calendar and the digits of the field.
    this.openButton.querySelector(".npd-day").textContent = this.text.n(CALENDARS[this.typing].parts(this.today).d);
    this.todayButton.hidden =
      !o.showInputToday ||
      this.isRange ||
      o.knownDate ||
      this.value !== null ||
      this.input.disabled ||
      this.input.readOnly ||
      this.isDateDisabled(this.today);
  }

  /** The line under the field: an error, a warning, or what was understood. */
  _drawEcho() {
    this._drawMeaning();
    const s = this.isRange ? (this.value?.[1] ?? this.value?.[0]) : this.value;
    // An AD date stays the same day whatever the BS calendar becomes.
    if (!this.options.warnUnconfirmed || this.error || this.only === "AD" || !Number.isFinite(s)) return;
    const { y } = CALENDARS.BS.parts(s);
    if (y <= NepaliDatePicker.confirmedYear) return;
    const { L, n } = this.text;
    const note = document.createElement("div");
    note.textContent = L(
      `The calendar for BS ${y} is not final yet, so this date can still move by a day.`,
      `वि.सं. ${n(y)} को पात्रो अझै अन्तिम भएको छैन, त्यसैले यो मिति एक दिन फेरिन सक्छ।`,
    );
    this.echo.append(note);
    this.echo.className = "npd-echo warn";
  }

  _drawMeaning() {
    const { L, t, n, long, show, lang, fiscalYearName, quarterName } = this.text;
    const { echo, error, options: o } = this;
    this.box.classList.toggle("bad", !!error);
    // Nothing is usually said under this field, so it keeps no empty line there.
    this.root.classList.toggle("npd-quiet", !o.showFiscalQuarter && !o.knownDate);
    this.fields.forEach((field, k) => field.setAttribute("aria-invalid", error?.k === k));
    echo.className = `npd-echo${error ? " err" : ""}`;
    if (error) {
      this.root.querySelectorAll(".npd-also").forEach((el) => (el.textContent = ""));
      echo.innerHTML = error.html;
      return;
    }
    if (this.value === null) {
      const example = show(this.today, this.typing);
      // The placeholder says the same.
      const said = o.showPlaceholder && !this.isRange && !this.input.placeholder;
      echo.textContent = o.showHint && !said ? L(`For example ${example}`, `उदाहरण: ${example}`) : "";
      return;
    }
    if (this.isRange) {
      const [a, b] = this.value;
      echo.textContent =
        b === null ? t("Now choose the end date") : o.showFiscalQuarter ? `${n(b - a + 1)} ${t("days")}` : "";
      return;
    }
    const s = this.value;
    const day = WEEKDAYS[lang][weekday(s)];
    const off = o.warnNonWorking && this._offReason(s);
    const refused = o.onDateDisabled === "warn" && this.reason(s);
    if (off || refused) {
      const next = this._nextWorkingDay(s);
      this.fixing = 0;
      echo.className = "npd-echo warn";
      echo.innerHTML = `${day}, ${escapeHtml(refused || off)}${L(".", "।")}${
        next === null
          ? ""
          : ` <button type="button" data-fix="${next}">${L(
              `Use ${WEEKDAYS.en[weekday(next)]}, ${long(next, this.typing)}`,
              `${WEEKDAYS.np[weekday(next)]}, ${long(next, this.typing)} राख्नुहोस्`,
            )}</button>`
      }`;
      return;
    }
    if (o.knownDate) {
      const a = CALENDARS.BS.parts(s);
      const b = CALENDARS.BS.parts(this.today);
      const age = b.y - a.y - (b.m < a.m || (b.m === a.m && b.d < a.d) ? 1 : 0);
      echo.textContent = age < 0 ? day : `${day}, ${L(`age ${age}`, `उमेर ${n(age)}`)}`;
      return;
    }
    echo.textContent = o.showFiscalQuarter
      ? `${day}, ${fiscalYearName(fiscalYear(s), this.only === "AD")} ${quarterName(fiscalQuarter(s))}`
      : "";
  }

  /* ---------------------------------------------------------------- */
  /* Theme                                                             */
  /* ---------------------------------------------------------------- */

  /** Light, dark, system, admin, or auto: whatever the page itself declares. */
  syncTheme() {
    const o = this.options;
    let mode = o.theme;
    if (mode !== "dark" && mode !== "light" && mode !== "system") {
      const page = document.documentElement.dataset.theme || document.documentElement.dataset.bsTheme;
      mode = page === "dark" || page === "auto" ? page : "light";
    }
    const dark = mode === "dark" || (mode !== "light" && NepaliDatePicker._night()?.matches);
    const look = o.themeOptions || {};
    let brand = toHex(look.brandColor) || NAMED_THEMES[o.theme];
    if (!brand && o.theme === "admin") {
      const page = getComputedStyle(document.documentElement);
      brand = ["--button-bg", "--primary"].map((v) => toHex(page.getPropertyValue(v).trim())).find(Boolean);
    }
    const holiday = toHex(look.holidayColor);
    const data = {
      npdTheme: dark ? "dark" : "light",
      npdDensity: o.density,
      npdCorner: look.corners || "slight",
      npdDay: look.selectedDay || "box",
      npdHead: look.monthYearStyle || "boxed",
      npdShadow: look.shadow || "soft",
    };
    Object.assign(this.root.dataset, data);
    const colors = brand || holiday ? palette(brand || BRAND, holiday || HOLIDAY, dark) : null;
    for (const key of ["accent", "accent-ink", "range", "off"]) {
      if (colors) this.root.style.setProperty(`--npd-${key}`, colors[key]);
      else this.root.style.removeProperty(`--npd-${key}`);
    }
  }

  applyTheme(theme) {
    this.options.theme = theme;
    this.syncTheme();
  }

  static _night() {
    return typeof matchMedia === "function" ? matchMedia("(prefers-color-scheme:dark)") : null;
  }

  /* ---------------------------------------------------------------- */
  /* Opening and closing                                               */
  /* ---------------------------------------------------------------- */

  toggle() {
    if (this.isOpen) this.close(true);
    else this.open();
  }

  open() {
    if (this.isOpen || this.input.disabled || this.input.readOnly) return;
    for (const picker of NepaliDatePicker.instances.values()) picker.close();
    this.isOpen = true;
    this.jump = null;
    this.viewCalendar = this.display;
    this.draft = this.value;
    this.cursor = this._valueAt(0) ?? this._start();
    this.fiscalYear = Math.min(fiscalYear(this.cursor), LAST_BS_YEAR - 1);
    this.view = null;
    this.syncTheme();
    this.picker.hidden = false;
    this.picker.showPopover?.();
    this.openButton.setAttribute("aria-expanded", "true");
    this.render();
    this.position();

    this._whileOpen = new AbortController();
    const { signal } = this._whileOpen;
    document.addEventListener("pointerdown", (e) => !this.root.contains(e.target) && this.close(), { signal });
    window.addEventListener("resize", () => this.position(), { signal });
    window.addEventListener("scroll", (e) => !this.picker.contains(e.target) && this.position(), {
      signal,
      capture: true,
      passive: true,
    });
    this.picker
      .querySelector("td[tabindex='0'], .npd-fy .in, .npd-fy>button")
      ?.focus({ preventScroll: true });
    this.options.onOpen?.(this);
  }

  /** The day shown when the field is empty. */
  _start() {
    const day = this.today;
    if (this.maxDate !== null && day > this.maxDate) return this.maxDate;
    if (this.minDate !== null && day < this.minDate) return this.minDate;
    return day;
  }

  close(returnFocus = false) {
    if (!this.isOpen) return;
    this.isOpen = false;
    this._whileOpen.abort();
    if (this.picker.isConnected && this.picker.matches(":popover-open")) this.picker.hidePopover();
    this.picker.hidden = true;
    this.openButton.setAttribute("aria-expanded", "false");
    if (returnFocus) this.openButton.focus();
    this.options.onClose?.(this);
  }

  position() {
    const pop = this.picker;
    const style = pop.style;
    style.left = style.top = "";
    if (innerWidth <= WIDE) return; // a sheet at the bottom of the screen, placed by the stylesheet
    const gap = 5;
    const edge = 8;
    const field = this.box.getBoundingClientRect();
    const { width, height } = pop.getBoundingClientRect();
    const fitsBelow = innerHeight - field.bottom >= height + gap + edge;
    const fitsAbove = field.top >= height + gap + edge;
    const above = this.options.position === "top" ? fitsAbove : !fitsBelow && fitsAbove;
    const top = above ? field.top - height - gap : Math.min(field.bottom + gap, innerHeight - height - edge);
    style.left = `${Math.max(edge, Math.min(field.left, innerWidth - width - edge))}px`;
    style.top = `${Math.max(edge, top)}px`;
  }

  /* ---------------------------------------------------------------- */
  /* Drawing the panel                                                 */
  /* ---------------------------------------------------------------- */

  /** True when each day box holds one date only. */
  get _solo() {
    return !!this.only || this.options.dayBoxShows !== "both";
  }

  render() {
    if (!this.isOpen) return;
    const pop = this.picker;
    pop.classList.toggle("one", this._solo);
    pop.classList.toggle("line", this._solo && this.isRange);
    if (this.kind === "period") return this._drawPeriod();

    const { t, n } = this.text;
    const o = this.options;
    const range = this.kind === "range";
    const p = CALENDARS[this.viewCalendar].parts(this.cursor);
    const ahead = this.view ? p.y * 12 + p.m - (this.view.y * 12 + this.view.m) : -1;
    if (ahead < 0 || ahead > (range && innerWidth > WIDE ? 1 : 0)) this.view = { y: p.y, m: p.m };

    let html = '<div class="npd-body">';
    if (range) {
      this.presets = this._presets();
      const chosen = (days) => this.draft?.[0] === days[0] && this.draft?.[1] === days[1];
      html += `<div class="npd-rail">${this.presets
        .map((x, i) =>
          x ? `<button type="button" data-p="${i}" aria-pressed="${chosen(x[1])}">${t(x[0])}</button>` : "<hr>",
        )
        .join("")}</div>`;
    }
    html += `<div class="npd-months">${this._month(0)}${range ? this._month(1) : ""}</div></div>`;
    if (range) html += '<div class="npd-status" aria-live="polite"></div>';

    const button = (action, label, attrs = "") =>
      `<button type="button" data-a="${action}" ${attrs}>${t(label)}</button>`;
    const gap = '<span class="gap"></span>';
    html += '<div class="npd-foot">';
    if (range) {
      const ready = this.draft && this.draft[1] !== null;
      html += `${button("clear", "Clear")}${gap}${button("cancel", "Cancel")}${button("apply", "Apply", `class="go" ${ready ? "" : "disabled"}`)}`;
    } else {
      if (this.withTime) {
        html += `<label class="npd-time">${t("Time")} <input type="time" data-time value="${(this.time || this._defaultTime()).slice(0, 5)}"></label>`;
      }
      if (o.tenorDays.length) {
        html += o.tenorDays
          .map((d) => `<button type="button" data-add="${Number(d)}">+${n(Number(d))} ${t("days")}</button>`)
          .join("");
      } else if (o.showTodayButton) {
        html += button("today", "Today", this.isDateDisabled(this.today) ? "disabled" : "");
      }
      if (o.showClearButton) html += gap + button("clear", "Clear");
      if (this.withTime) html += button("done", "Done", 'class="go"');
    }
    pop.innerHTML = `${html}</div>`;
    if (range) this._drawStatus();
  }

  /** ‹ label ›: one pair of arrows for each unit. */
  _stepper(middle, previous, next, previousLabel, nextLabel, cls = "") {
    return `<span class="npd-step ${cls}">
      <button type="button" class="npd-nav" ${previous} aria-label="${previousLabel}">${ICONS.left}</button>${middle}
      <button type="button" class="npd-nav" ${next} aria-label="${nextLabel}">${ICONS.right}</button></span>`;
  }

  _jumpButton(kind, text, label) {
    return `<button type="button" class="npd-jump" data-j="${kind}" aria-label="${label}, ${text}">${text}</button>`;
  }

  _calendarSwitch() {
    if (this.only || !this.options.showCalendarSwitch) return "";
    return `<span class="npd-sw" role="group" aria-label="${this.text.L("Calendar", "पात्रो")}">${["BS", "AD"]
      .map((c) => `<button type="button" data-cal="${c}" aria-pressed="${this.viewCalendar === c}">${c}</button>`)
      .join("")}</span>`;
  }

  /** One month of days. `slot` 1 is the second month of a range. */
  _month(slot) {
    if (slot === 0 && this.jump) return this._jumpBox();
    const { L, n, t, long, lang, shortMonth } = this.text;
    const o = this.options;
    const c = this.viewCalendar;
    const oc = other(c);
    const C = CALENDARS[c];
    const names = MONTHS[lang];
    const k = this.view.y * 12 + this.view.m - 1 + slot;
    const y = Math.floor(k / 12);
    const m = (k % 12) + 1;
    if (y > C.max || y < C.min) return "";

    const len = C.len(y, m);
    const first = C.serial(y, m, 1);
    const last = first + len - 1;
    const weekStart = Number(o.weekStart) || 0;
    const lead = (weekday(first) - weekStart + 7) % 7;

    const yearFirst = o.headerOrder === "year-month";
    let html = '<div><div class="npd-head">';
    if (slot === 0) {
      const steppers = [
        this._stepper(
          this._jumpButton("m", names[c][m - 1], L("Choose month", "महिना छान्नुहोस्")),
          'data-nav="-1"',
          'data-nav="1"',
          L("Previous month", "अघिल्लो महिना"),
          L("Next month", "अर्को महिना"),
          "mon",
        ),
        this._stepper(
          this._jumpButton("y", n(y), L("Choose year", "वर्ष छान्नुहोस्")),
          'data-nav="-12"',
          'data-nav="12"',
          L("Previous year", "अघिल्लो वर्ष"),
          L("Next year", "अर्को वर्ष"),
        ),
      ];
      html += (yearFirst ? steppers.reverse() : steppers).join("") + this._calendarSwitch();
    } else {
      const title = [names[c][m - 1], n(y)];
      html += `<b class="npd-title2">${(yearFirst ? title.reverse() : title).join(" ")}</b>`;
    }
    html += "</div>";
    if (!this._solo) {
      const a = CALENDARS[oc].parts(clamp(first));
      const b = CALENDARS[oc].parts(clamp(last));
      const until = a.m === b.m ? "" : ` – ${names[oc][b.m - 1]}`;
      html += `<div class="npd-span">${names[oc][a.m - 1]}${a.y === b.y ? "" : ` ${n(a.y)}`}${until} ${n(b.y)} ${oc}</div>`;
    }

    html += `<table class="npd-grid" role="grid" aria-label="${names[c][m - 1]} ${n(y)} ${c}"><thead><tr>`;
    for (let i = 0; i < 7; i++) {
      const day = (i + weekStart) % 7;
      html += `<th scope="col" abbr="${WEEKDAYS[lang][day]}" class="${this.weeklyOff.has(day) ? "off" : ""}">${WEEKDAYS_SHORT[lang][day]}</th>`;
    }
    html += "</tr></thead><tbody>";

    const chosen = this.isRange ? this.draft : this.draft === null ? null : [this.draft, this.draft];
    const cells = Math.ceil((lead + len) / 7) * 7;
    for (let i = 0; i < cells; i++) {
      const s = first + i - lead;
      const adjacent = s < first || s > last;
      if (i % 7 === 0) html += "<tr>";
      if (s > LAST || s < FIRST || (adjacent && !o.showNeighbourDays)) html += "<td></td>";
      else {
        const q = CALENDARS[oc].parts(s);
        const why = this.isDateDisabled(s) ? this.reason(s) : null;
        const holiday = o.showHolidays ? this.holidays.get(s) : null;
        const off = holiday || (this.weeklyOff.has(weekday(s)) ? t("Weekly off") : null);
        const isEnd = !adjacent && chosen && (s === chosen[0] || s === chosen[1]);
        const inside = !adjacent && chosen && chosen[1] !== null && s > chosen[0] && s < chosen[1];
        const cls = [
          this._solo ? "" : "two",
          adjacent ? "adj" : "",
          off ? "off" : "",
          holiday ? "hol" : "",
          s === this.today ? "today" : "",
          isEnd ? "sel" : inside ? "in" : "",
          why ? "no" : "",
        ];
        const label = [
          `${WEEKDAYS[lang][weekday(s)]} ${long(s, c)}`,
          this.only ? "" : long(s, oc),
          off,
          why !== off && why,
        ];
        const second = this._solo
          ? ""
          : `<small${q.d === 1 ? ' class="mon"' : ""}>${q.d === 1 ? shortMonth(oc, q.m) : n(q.d)}</small>`;
        html += `<td role="gridcell" data-s="${s}" class="${cls.filter(Boolean).join(" ")}"
          tabindex="${!adjacent && s === this.cursor ? 0 : -1}" aria-selected="${!!isEnd}"
          ${why ? 'aria-disabled="true"' : ""} ${s === this.today ? 'aria-current="date"' : ""}
          aria-label="${escapeHtml(label.filter(Boolean).join(", "))}"><b>${n(C.parts(s).d)}</b>${second}</td>`;
      }
      if (i % 7 === 6) html += "</tr>";
    }
    return `${html}</tbody></table></div>`;
  }

  /** A month or year is offered only if at least one of its days can be used. */
  _usable(from, to) {
    for (let s = clamp(from); s <= clamp(to); s++) if (!this.isDateDisabled(s)) return true;
    return false;
  }

  /** The month grid or the 20-year grid that replaces the days. */
  _jumpBox() {
    const { L, n, t, lang, shortMonth } = this.text;
    const J = this.jump;
    const period = this.kind === "period";
    const c = period ? "BS" : this.viewCalendar;
    const oc = other(c);
    const C = CALENDARS[c];
    const now = C.parts(this.today);
    const at = period ? { y: this.fiscalYear } : this.view;
    const head = (middle, previous, next) =>
      `<div class="npd-head">${this._stepper(middle, 'data-jp="-1"', 'data-jp="1"', previous, next, "wide")}${this._calendarSwitch()}</div>`;
    const cell = ({ attr, chosen, current, usable, main, sub, focus }) =>
      `<button type="button" ${attr} class="${chosen ? "sel" : ""} ${current ? "now" : ""}" tabindex="${focus ? 0 : -1}"
        aria-pressed="${chosen}" ${current ? 'aria-current="date"' : ""} ${usable ? "" : 'aria-disabled="true"'}>${main}${
          this._solo ? "" : `<small>${sub}</small>`
        }</button>`;

    if (J.kind === "m") {
      let html = head(
        this._jumpButton("y", n(J.y), L("Choose year", "वर्ष छान्नुहोस्")),
        L("Previous year", "अघिल्लो वर्ष"),
        L("Next year", "अर्को वर्ष"),
      );
      html += `<div class="npd-jgrid m" role="group" aria-label="${L("Months of", "महिनाहरू")} ${n(J.y)}">`;
      const focus = J.focus ?? (J.y === at.y ? at.m : 1);
      for (let m = 1; m < 13; m++) {
        const a = clamp(C.serial(J.y, m, 1));
        const b = clamp(a + C.len(J.y, m) - 1);
        const [ma, mb] = [a, b].map((s) => CALENDARS[oc].parts(s).m);
        html += cell({
          attr: `data-jm="${m}"`,
          chosen: J.y === at.y && m === at.m,
          current: J.y === now.y && m === now.m,
          usable: this._usable(a, b),
          main: MONTHS[lang][c][m - 1],
          sub: `${shortMonth(oc, ma)}${ma === mb ? "" : ` – ${shortMonth(oc, mb)}`}`,
          focus: m === focus,
        });
      }
      return `<div class="npd-jbox">${html}</div></div>`;
    }

    const from = Math.max(J.page, C.min);
    const to = Math.min(J.page + 19, C.max - (period ? 1 : 0));
    const focus = J.focus ?? (at.y >= from && at.y <= to ? at.y : from);
    const shift = period && this.only === "AD" ? 57 : 0;
    const thisYear = period ? fiscalYear(this.today) : now.y;
    let html = head(
      `<b class="npd-title2">${n(from - shift)} – ${n(to - shift)}</b>`,
      L("Earlier years", "अघिल्ला वर्षहरू"),
      L("Later years", "पछिल्ला वर्षहरू"),
    );
    html += `<div class="npd-jgrid y" role="group" aria-label="${L("Years", "वर्षहरू")}">`;
    for (let y = J.page; y < J.page + 20; y++) {
      if (y < from || y > to) {
        html += "<span></span>";
        continue;
      }
      const a = clamp(period ? fiscalMonth(y, 0)[0] : C.serial(y, 1, 1));
      const b = clamp(period ? fiscalMonth(y, 11)[1] : C.serial(y, 12, 1) + C.len(y, 12) - 1);
      const [ya, yb] = [a, b].map((s) => CALENDARS[oc].parts(s).y);
      html += cell({
        attr: `data-jy="${y}"`,
        chosen: y === at.y,
        current: y === thisYear,
        usable: this._usable(a, b),
        main: n(period ? `${y - shift}/${two((y - shift + 1) % 100)}` : y),
        sub: n(ya === yb ? ya : `${ya}/${two(yb % 100)}`),
        focus: y === focus,
      });
    }
    return `<div class="npd-jbox">${html}</div><label class="npd-goto">${t("Go to year")}
      <input type="text" data-goto inputmode="numeric" maxlength="4" autocomplete="off" placeholder="${n(thisYear - shift)}"></label></div>`;
  }

  _presets() {
    const now = this.today;
    const C = CALENDARS[this.viewCalendar];
    const { y, m } = C.parts(now);
    const month = (year, mm) => {
      const a = C.serial(year, mm, 1);
      return [a, a + C.len(year, mm) - 1];
    };
    const fy = fiscalYear(now);
    const q = fiscalQuarter(now) - 1;
    const year = (f) => [fiscalMonth(f, 0)[0], fiscalMonth(f, 11)[1]];
    return [
      ["Today", [now, now]],
      ["Last 30 days", [now - 29, now]],
      null,
      ["This month", month(y, m)],
      ["Last month", m > 1 ? month(y, m - 1) : month(y - 1, 12)],
      null,
      ["This quarter", fiscalQuarterDays(fy, q)],
      ["Last quarter", q ? fiscalQuarterDays(fy, q - 1) : fiscalQuarterDays(fy - 1, 3)],
      null,
      ["Fiscal year to date", [fiscalMonth(fy, 0)[0], now]],
      ["This fiscal year", year(fy)],
      ["Last fiscal year", year(fy - 1)],
    ];
  }

  _drawStatus() {
    const { t, n, long } = this.text;
    const d = this.draft;
    const c = this.viewCalendar;
    const range = (cal) => `${long(d[0], cal)} – ${long(d[1], cal)}`;
    let html;
    if (!d) html = t("Choose a start date");
    else if (d[1] === null) {
      html = `<b>${long(d[0], c)}</b>${this._solo ? ". " : "<br>"}${t("Now choose the end date")}`;
    } else {
      html = `<b>${range(c)}</b>, ${n(d[1] - d[0] + 1)} ${t("days")}${this._solo ? "" : `<br>${range(other(c))}`}`;
    }
    this.picker.querySelector(".npd-status").innerHTML = html;
  }

  /** Fiscal months, quarters and the whole year. */
  _drawPeriod() {
    const { L, t, n, long, lang, fiscalYearName, quarterName } = this.text;
    if (this.jump) {
      this.picker.innerHTML = `<div class="npd-fy">${this._jumpBox()}</div>`;
      return;
    }
    const y = this.fiscalYear;
    const d = this.draft;
    const day = (s) => {
      const p = CALENDARS.AD.parts(s);
      return `${n(p.d)} ${MONTHS[lang].AD[p.m - 1]}`;
    };
    const span = (a, b) => `${day(a)} – ${day(b)}`;
    const button = (a, b, label, cls = "") => {
      const chosen = !!d && d[1] !== null && a >= d[0] && b <= d[1];
      const usable = !this.isDateDisabled(a) && !this.isDateDisabled(b);
      return `<button type="button" class="${cls} ${chosen ? "in" : ""}" data-r="${a},${b}" aria-pressed="${chosen}" ${usable ? "" : 'aria-disabled="true"'}>${label}</button>`;
    };

    let html = `<div class="npd-fy"><div class="npd-head">${this._stepper(
      this._jumpButton("y", fiscalYearName(y, this.only === "AD"), L("Choose fiscal year", "आर्थिक वर्ष छान्नुहोस्")),
      'data-fy="-1"',
      'data-fy="1"',
      L("Previous fiscal year", "अघिल्लो आर्थिक वर्ष"),
      L("Next fiscal year", "अर्को आर्थिक वर्ष"),
      "wide",
    )}${this._calendarSwitch()}</div>`;
    for (let q = 0; q < 4; q++) {
      html += button(...fiscalQuarterDays(y, q), quarterName(q + 1, true), "q");
      for (let i = q * 3; i < q * 3 + 3; i++) {
        const [a, b, m] = fiscalMonth(y, i);
        const label =
          this._solo && this.viewCalendar === "AD"
            ? span(a, b)
            : MONTHS[lang].BS[m - 1] + (this._solo ? "" : `<small>${span(a, b)}</small>`);
        html += button(a, b, label, this.today >= a && this.today <= b ? "now" : "");
      }
    }
    html += `${button(fiscalMonth(y, 0)[0], fiscalMonth(y, 11)[1], t("Whole year"), "year")}</div>`;
    const c = this.viewCalendar;
    const status = d && d[1] !== null ? `<b>${long(d[0], c)} – ${long(d[1], c)}</b>, ${n(d[1] - d[0] + 1)} ${t("days")}` : "";
    this.picker.innerHTML = `${html}<div class="npd-status">${status}</div>`;
  }

  /** Why a day is locked, its holiday name or its tithi, beside the day. */
  _tip(td) {
    this.picker.querySelector(".npd-tip")?.remove();
    if (!td) return;
    const s = Number(td.dataset.s);
    const lines = [this.reason(s), this.options.showHolidays && this.holidays.get(s)];
    if (this.options.showTithi) {
      const tithi = NepaliDatePicker._tithi(s, () => td.isConnected && td.matches(":hover, :focus") && this._tip(td));
      lines.push(tithi);
    }
    const text = [...new Set(lines.filter(Boolean))].join(", ");
    if (!text) return;
    const tip = document.createElement("div");
    tip.className = "npd-tip";
    tip.textContent = text;
    tip.setAttribute("aria-hidden", "true");
    this.picker.append(tip);
    const panel = this.picker.getBoundingClientRect();
    const cell = td.getBoundingClientRect();
    const top = cell.top - panel.top - tip.offsetHeight - 3;
    const left = cell.left - panel.left + (cell.width - tip.offsetWidth) / 2;
    tip.style.left = `${Math.max(4, Math.min(panel.width - tip.offsetWidth - 6, left))}px`;
    tip.style.top = `${(top < 4 ? cell.bottom - panel.top + 3 : top) + this.picker.scrollTop}px`;
  }

  static _loadWasm() {
    this._wasmLoading ??= import("./pkg/npdatetime_wasm.js").then(async (module) => {
      await module.default();
      this._wasm = module;
      return module;
    });
    return this._wasmLoading;
  }

  /** Lunar day from the WASM library, which is loaded only when it is needed. */
  static _tithi(serial, whenReady) {
    if (this._wasm) {
      const date = this._wasm.NepaliDate.fromGregorian(...dateObject(serial).toGregorian());
      const tithi = date.tithi();
      date.free();
      return tithi;
    }
    this._loadWasm().then(whenReady, (error) => console.warn("NepaliDatePicker: tithi is not available.", error));
    return null;
  }

  /** Shade the days between a chosen start and the day pointed at. */
  _preview(serial) {
    if (this.kind !== "range" || !this.draft || this.draft[1] !== null) return;
    const start = this.draft[0];
    this.picker.querySelectorAll("td[data-s]:not(.adj)").forEach((td) => {
      const x = Number(td.dataset.s);
      const inside = serial !== undefined && x !== start && x >= Math.min(start, serial) && x <= Math.max(start, serial);
      td.classList.toggle("in", inside);
    });
  }

  /* ---------------------------------------------------------------- */
  /* Using the panel                                                   */
  /* ---------------------------------------------------------------- */

  _pick(serial) {
    this.cursor = serial;
    if (this.reason(serial)) this._announceDisabled(serial, "picker");
    if (this.isDateDisabled(serial)) {
      this.render();
      return this._focusDay();
    }
    if (this.kind === "range") {
      const d = this.draft;
      this.draft = !d || d[1] !== null ? [serial, null] : [Math.min(d[0], serial), Math.max(d[0], serial)];
      this.render();
      return this._focusDay();
    }
    this._commit(serial);
    if (this.options.closeOnSelect && !this.withTime) this.close(true);
    else this._focusDay();
  }

  _focusDay() {
    const td = this.picker.querySelector(`td[data-s="${this.cursor}"]:not(.adj)`);
    td?.focus({ preventScroll: true });
    this._tip(td);
  }

  _setTime(text) {
    if (!/^\d{2}:\d{2}/.test(text)) return;
    this.time = text;
    if (this.value === null) return;
    const changed = this.updateInput();
    this.fields[0].value = this._textAt(0);
    if (changed) this.options.onChange?.(this.selected, this);
  }

  _setJump(jump, selector) {
    this.jump = jump;
    this.render();
    this.position();
    this.picker
      .querySelector(selector || (jump ? ".npd-jgrid [tabindex='0']" : "td[tabindex='0']"))
      ?.focus({ preventScroll: true });
  }

  _toYear(y) {
    if (this.kind === "period") {
      this.fiscalYear = y;
      return this._setJump(null, "[data-j=y]");
    }
    this._setJump({ kind: "m", y });
  }

  _toMonth(m) {
    const C = CALENDARS[this.viewCalendar];
    const { y } = this.jump;
    const first = C.serial(y, m, 1);
    const len = C.len(y, m);
    let s = clamp(first + Math.min(C.parts(this.cursor).d, len) - 1);
    if (this.isDateDisabled(s)) {
      for (let i = 0; i < len; i++) {
        if (!this.isDateDisabled(clamp(first + i))) {
          s = clamp(first + i);
          break;
        }
      }
    }
    this.cursor = s;
    this.view = { y, m };
    this._setJump(null);
  }

  /** Years that the year grid offers. */
  _yearLimits() {
    return this.kind === "period" ? { min: FIRST_BS_YEAR, max: LAST_BS_YEAR - 1 } : CALENDARS[this.viewCalendar];
  }

  _goto(input) {
    const text = latinDigits(input.value);
    const year = Number(text) + (this.kind === "period" && this.only === "AD" ? 57 : 0);
    const { min, max } = this._yearLimits();
    const ok = /^\d{4}$/.test(text) && year >= min && year <= max;
    input.setAttribute("aria-invalid", text.length === 4 && !ok);
    if (ok) this._toYear(year);
  }

  _click(e) {
    const day = e.target.closest("td[data-s]");
    if (day) return this._pick(Number(day.dataset.s));
    const b = e.target.closest("button");
    if (!b || b.disabled) return;
    const d = b.dataset;
    if (d.j) {
      const y = this.kind === "period" ? this.fiscalYear : (this.jump?.y ?? this.view.y);
      return this._setJump(d.j === "m" ? { kind: "m", y } : { kind: "y", page: Math.floor(y / 20) * 20, focus: y });
    }
    if (b.getAttribute("aria-disabled") === "true") return;
    if (d.cal) {
      this.switchMode(d.cal);
      return this.picker.querySelector(`[data-cal="${d.cal}"]`).focus();
    }
    if (d.jm) return this._toMonth(Number(d.jm));
    if (d.jy) return this._toYear(Number(d.jy));
    if (d.jp) return this._turnPage(Number(d.jp));
    if (d.nav) return this._navigate(Number(d.nav));
    if (d.fy) {
      const { min, max } = this._yearLimits();
      this.fiscalYear = Math.max(min, Math.min(max, this.fiscalYear + Number(d.fy)));
      this.render();
      return this.picker.querySelector(`[data-fy="${d.fy}"]`).focus();
    }
    if (d.r) {
      this._commit(d.r.split(",").map(Number));
      return this.close(true);
    }
    if (d.p) {
      this.jump = null;
      this.draft = this.presets[d.p][1];
      this.cursor = this.draft[0];
      this.view = null;
      this.render();
      return this.picker.querySelector(`[data-p="${d.p}"]`).focus();
    }
    if (d.add) {
      const s = clamp((this._base() ?? this.today) + Number(d.add));
      return this._pick(s);
    }
    if (d.a === "today") this.selectToday();
    else if (d.a === "clear") this.clear();
    else if (d.a === "cancel" || d.a === "done") this.close(true);
    else if (d.a === "apply") {
      const refused = this.draft.find((s) => this.isDateDisabled(s));
      if (refused !== undefined) {
        this.picker.querySelector(".npd-status").innerHTML =
          `<em>${this.text.long(refused, this.viewCalendar)}: ${escapeHtml(this.reason(refused))}</em>`;
        return;
      }
      this._commit(this.draft);
      this.close(true);
    }
  }

  _turnPage(step) {
    const J = this.jump;
    const { min, max } = this._yearLimits();
    if (J.kind === "m") {
      if (J.y + step >= min && J.y + step <= max) this._setJump({ kind: "m", y: J.y + step }, `[data-jp="${step}"]`);
      return;
    }
    const page = J.page + step * 20;
    if (page <= max && page + 19 >= min) this._setJump({ kind: "y", page }, `[data-jp="${step}"]`);
  }

  _navigate(months) {
    const C = CALENDARS[this.viewCalendar];
    const k = this.view.y * 12 + this.view.m - 1 + months;
    const y = Math.floor(k / 12);
    const m = (k % 12) + 1;
    if (y < C.min || y > C.max) return;
    this.view = { y, m };
    this.cursor = clamp(C.serial(y, m, Math.min(C.parts(this.cursor).d, C.len(y, m))));
    this.render();
    this.position();
    this.picker.querySelector(`[data-nav="${months}"]`).focus();
  }

  _key(e) {
    if (e.key === "Escape") {
      e.stopPropagation();
      e.preventDefault();
      if (this.jump) return this._setJump(null, `[data-j="${this.jump.kind}"]`);
      return this.close(true);
    }
    // Enter in the year or time box must not submit the form around the field.
    if (e.key === "Enter" && e.target.matches("input")) {
      e.preventDefault();
      if (e.target.matches("[data-time]")) this.close(true);
      return;
    }
    const cell = e.target.closest(".npd-jgrid button");
    if (cell) return this._jumpKey(e, cell);
    if (!e.target.closest("td[data-s]")) return;

    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      return this._pick(this.cursor);
    }
    const s = this.cursor;
    const inWeek = (weekday(s) - (Number(this.options.weekStart) || 0) + 7) % 7;
    const steps = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7, Home: -inWeek, End: 6 - inWeek };
    const pages = { PageUp: -1, PageDown: 1 };
    if (!(e.key in steps) && !(e.key in pages)) return;
    e.preventDefault();
    this.cursor = clamp(
      e.key in steps ? s + steps[e.key] : addMonths(s, pages[e.key] * (e.shiftKey ? 12 : 1), this.viewCalendar),
    );
    this.render();
    this.position();
    this._focusDay();
    this._preview(this.cursor);
  }

  _jumpKey(e, cell) {
    const J = this.jump;
    const years = J.kind === "y";
    const columns = years ? 5 : 3;
    const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -columns, ArrowDown: columns }[e.key];
    const page = { PageUp: -1, PageDown: 1 }[e.key];
    if (step === undefined && page === undefined) return;
    e.preventDefault();
    const { min, max } = this._yearLimits();
    if (years) {
      const y = Math.max(min, Math.min(max, Number(cell.dataset.jy) + (step ?? page * 20)));
      return this._setJump({ kind: "y", page: Math.floor(y / 20) * 20, focus: y });
    }
    const k = J.y * 12 + Number(cell.dataset.jm) - 1 + (step ?? page * 12);
    const month = Math.max(min * 12, Math.min(max * 12 + 11, k));
    this._setJump({ kind: "m", y: Math.floor(month / 12), focus: (month % 12) + 1 });
  }

  /* ---------------------------------------------------------------- */
  /* Public actions                                                    */
  /* ---------------------------------------------------------------- */

  /** Show the other calendar in the panel. The submitted value does not change. */
  switchMode(mode) {
    if (this.only || (mode !== "BS" && mode !== "AD")) return;
    this.viewCalendar = mode;
    this.view = null;
    if (this.kind !== "period") this.jump = null;
    this.render();
  }

  selectToday() {
    if (this.isDateDisabled(this.today)) return;
    this._accept(this.today, 0);
    this.close(true);
  }

  clear() {
    this.time = null;
    this._commit(null);
    this.close(true);
  }

  /** Remove the picker and put the original input back as it was. */
  destroy() {
    NepaliDatePicker._released.add(this.input);
    this._remove();
  }

  _remove() {
    this.close();
    this._abort.abort();
    this._attributes.disconnect();
    this.input.setCustomValidity("");
    for (const source of this.sources) {
      delete source.value;
      source.classList.remove("npd-source");
      if (!source.className) source.removeAttribute("class");
      source.removeAttribute("aria-hidden");
      source.removeAttribute("data-npd-id");
      if (source._npdTabindex === null) source.removeAttribute("tabindex");
      else source.setAttribute("tabindex", source._npdTabindex);
      if (source.dataset.npdateType) {
        source.type = source.dataset.npdateType;
        delete source.dataset.npdateType;
      }
    }
    this.root._npd = null;
    if (this.root.parentNode) this.root.replaceWith(...this.sources);
    NepaliDatePicker.instances.delete(this.input);
  }

  /* ---------------------------------------------------------------- */
  /* Page set-up                                                       */
  /* ---------------------------------------------------------------- */

  static init(selector = 'input[type="npdate"], input[data-npdate]', options = {}) {
    document.querySelectorAll(selector).forEach((input) => this._initSingle(input, options));
    this._rules.push({ selector, options });
    if (this._watching) return;
    this._watching = true;

    new MutationObserver((mutations) => {
      let removed = false;
      for (const { addedNodes, removedNodes } of mutations) {
        removed ||= removedNodes.length > 0;
        for (const node of addedNodes) {
          if (node.nodeType !== Node.ELEMENT_NODE || !node.isConnected) continue;
          for (const rule of this._rules) {
            const inputs = node.matches(rule.selector) ? [node] : node.querySelectorAll(rule.selector);
            inputs.forEach((input) => this._released.has(input) || this._initSingle(input, rule.options));
          }
        }
      }
      if (removed) for (const [input, picker] of this.instances) if (!input.isConnected) picker._remove();
    }).observe(document.body || document.documentElement, { childList: true, subtree: true });

    const syncAll = () => this.instances.forEach((picker) => picker.syncTheme());
    new MutationObserver(syncAll).observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme", "data-bs-theme"],
    });
    this._night()?.addEventListener("change", syncAll);
  }

  /**
   * Correct the BS calendar of every picker on the page.
   *
   * `source` is the address of a JSON document, or its content:
   *   {"2083": [31, 31, 32, ...]}, [{"year": 2083, "months": [31, 31, 32, ...]}],
   *   or either of them under the key "years". Null is the built-in calendar.
   *   "confirmed": 2084 in an object is the last year that is final.
   * The Rust library (WASM) reads and checks it. Resolves to the years that
   * differ from the built-in calendar; rejects, and changes nothing, when the
   * data cannot be right.
   */
  static async useCalendar(source) {
    const turn = (this._calendarTurn = (this._calendarTurn || 0) + 1);
    let data = source ?? {};
    if (typeof data === "string") {
      const response = await fetch(data, { headers: { Accept: "application/json" } });
      if (!response.ok) throw new Error(`Calendar data: ${data} answered ${response.status}`);
      data = await response.json();
    }
    const wasm = await this._loadWasm().catch((error) => {
      // Blocked by the page's security policy, for example: the picker checks simple data itself.
      console.warn("NepaliDatePicker: the WASM library is not available.", error);
    });
    if (turn !== this._calendarTurn) return this.calendarYears; // a later call was made meanwhile
    let { years, confirmed } = this._calendarParts(data);
    if (wasm?.setCalendar) {
      try {
        years = JSON.parse(wasm.setCalendar(JSON.stringify(data)));
      } catch (error) {
        throw error instanceof Error ? error : new Error(String(error));
      }
    } else if (Array.isArray(years)) {
      years = Object.fromEntries(years.map((row) => [row.year, row.months]));
    }
    this._setYears(years, confirmed);
    return this.calendarYears;
  }

  /** Years that were put over the built-in calendar: {year: [12 month lengths]}. */
  static calendarYears = {};

  /** The last BS year whose calendar is final: the built-in one, or "confirmed" of the calendar data. */
  static confirmedYear = CONFIRMED_YEAR;

  /** Month lengths and the last final year, from any form of the data. */
  static _calendarParts(data) {
    if (Array.isArray(data)) return { years: data };
    const { confirmed, ...rest } = data;
    return { years: rest.years ?? rest, confirmed: confirmed ?? undefined };
  }

  static _setYears(years, confirmed = CONFIRMED_YEAR) {
    if (!Number.isInteger(confirmed) || confirmed < FIRST_BS_YEAR || confirmed > LAST_BS_YEAR) {
      throw new Error(`Calendar data: confirmed must be a year from ${FIRST_BS_YEAR} to ${LAST_BS_YEAR}`);
    }
    if (JSON.stringify(years) === JSON.stringify(this.calendarYears) && confirmed === this.confirmedYear) return;
    useYears(years);
    this.confirmedYear = confirmed;
    this.calendarYears = years;
    // Limits, holidays and values were read with the old calendar.
    for (const picker of this.instances.values()) {
      picker.close();
      picker._configure(picker._options);
      picker._read();
    }
  }

  /** The calendarData option: an address is loaded once, years from the server are used at once. */
  static _useCalendarOption(data) {
    const key = JSON.stringify(data);
    if (this._calendarOption === key) return;
    this._calendarOption = key;
    const failed = (error) => console.error("NepaliDatePicker: the built-in calendar stays in use.", error);
    if (typeof data === "string" || Array.isArray(data) || data.years) {
      this.useCalendar(data).catch(failed);
      return;
    }
    try {
      const { years, confirmed } = this._calendarParts(data);
      this._setYears(years, confirmed);
    } catch (error) {
      failed(error);
    }
  }

  /**
   * Give the browser's own date inputs this picker, now and when the page adds
   * more. They still submit an AD date as YYYY-MM-DD, and min and max still count.
   * `selector` may add inputs that hold the same text, such as "input.vDateField".
   */
  static replaceDateInputs(options = {}, selector = "") {
    // data-npdate-type: a copy of a table row whose input was already replaced
    const all = ['input[type="date"]', 'input[data-npdate-type="date"]', selector].filter(Boolean).join(", ");
    this.init(all, options);
  }

  static _initSingle(input, defaults = {}) {
    // Django's blank formset row is a template; its copies get a picker when they are added.
    if (this.instances.has(input) || input.name.includes("__prefix__")) return undefined;
    let options = { ...defaults };
    try {
      options = { ...options, ...JSON.parse(input.getAttribute("data-npdate-config") || "{}") };
    } catch (error) {
      console.error("NepaliDatePicker: data-npdate-config is not valid JSON.", input, error);
    }
    if (options.endInput === undefined && options.kind && options.kind !== "date") {
      options.endInput = input.closest("[data-npdate-range]")?.querySelector("[data-npdate-end]");
    }
    const picker = new NepaliDatePicker(input, options);
    input.dispatchEvent(new CustomEvent("npd:ready", { detail: { picker }, bubbles: true }));
    return picker;
  }

  static destroyWithin(container) {
    for (const [input, picker] of this.instances) if (container?.contains(input)) picker.destroy();
  }
}

export { CALENDARS, FIRST, LAST, contrast, exact, fiscalQuarter, fiscalYear, iso, nearSerial, toSerial, useYears };

if (typeof document !== "undefined") {
  window.NepaliDatePicker ??= NepaliDatePicker;
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => NepaliDatePicker.init());
  } else NepaliDatePicker.init();
}

export default NepaliDatePicker;
