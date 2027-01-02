import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";

import * as picker from "../picker.js";

const { CALENDARS, FIRST, LAST, contrast, createText, exact, iso, nearSerial, palette, toSerial, useYears } = picker;
const today = toSerial("AD:2026-12-31", "AD");
const text = (options = {}) => createText({ today, language: "en", ...options });

const read = (raw, calendar, options, settings) => {
  const r = text(settings).parse(raw, calendar, options);
  return r.err ? "error" : iso(r.s, "AD");
};

test("BS month lengths are those of data/calendar_bs.csv", () => {
  const rows = readFileSync(new URL("../../../data/calendar_bs.csv", import.meta.url), "utf8")
    .trim()
    .split(/\r?\n/)
    .slice(1)
    .map((line) => line.split(",").map(Number))
    .filter(([year]) => year >= 1975 && year <= 2100);

  assert.equal(rows.length, 126);

  for (const [year, ...months] of rows) {
    assert.deepEqual(
      Array.from({ length: 12 }, (_, i) => CALENDARS.BS.len(year, i + 1)),
      months.slice(0, 12),
      `year ${year}`,
    );
  }
});

test("Asar 2082 has 32 days, so the fiscal year began on 17 July 2025", () => {
  for (const [bs, ad] of [
    ["2082-03-32", "2025-07-16"],
    ["2082-04-01", "2025-07-17"],
    ["2082-05-01", "2025-08-17"],
  ]) {
    assert.equal(iso(toSerial(`BS:${bs}`, "BS"), "AD"), ad);
  }
});

test("every supported day converts to one BS date and one AD date and back", () => {
  assert.equal(iso(today, "BS"), "2083-09-16");
  assert.equal(iso(FIRST, "BS"), "1975-01-01");
  assert.equal(iso(LAST, "BS"), "2100-12-30");

  for (let s = FIRST; s <= LAST; s++) {
    for (const c of ["BS", "AD"]) {
      const { y, m, d } = CALENDARS[c].parts(s);
      assert.equal(CALENDARS[c].serial(y, m, d), s);
    }
  }
});

test("dates that do not exist are refused, never rolled forward", () => {
  assert.equal(exact(2083, 8, 30, "BS"), null);

  for (const raw of ["2083-08-30", "2083-13-01", "32 jan 2027", "31/02/2027 ad", "2083-09-00"]) {
    assert.equal(read(raw, "BS"), "error", raw);
  }

  const r = text().parse("2083-08-30", "BS");
  assert.equal(iso(r.alt.s, "BS"), "2083-08-29");
});

test("typed dates are read in any common form", () => {
  const forms = [
    "01 jan 2027",
    "jan 1, 2027",
    "January 1st 2027",
    "1-Jan-2027",
    "2027 jan 1",
    "Friday, 1 January 2027",
    "१ जनवरी २०२७",
    "17 poush 2083",
    "17 Paush, 2083",
    "१७ पुस २०८३",
    "१७ पौष २०८३",
    "२०८३ साल पुस १७ गते",
    "वि.सं. २०८३ पुस १७",
    "2083/09/17",
    "17/09/2083",
    "२०८३-०९-१७",
    "20830917",
    "2083-09-17 bs",
    "17 poush",
    "17",
    "tomorrow",
    "भोलि",
    "+1",
    "2027-01-01T10:30:00",
    "2027-01-01",
  ];

  for (const raw of forms) assert.equal(read(raw, "BS"), "2027-01-01", raw);
  assert.equal(read("2083-09-17", "AD"), "2027-01-01");
  assert.equal(read("+3m", "BS"), "2027-03-30");

  for (const raw of ["hello", "1 foo 2027", "01/02/27", "1 jan 2083 bs", "<b>1 jan 2027", "constructor"]) {
    assert.equal(read(raw, "BS"), "error", raw);
  }
});

test("a month-first format is read month first", () => {
  assert.equal(read("02/03/2027", "AD", {}, { format: "%m/%d/%Y" }), "2027-02-03");
  assert.equal(read("02/03/2027", "AD", {}, { format: "%d/%m/%Y" }), "2027-03-02");
});

test("whatever is shown can be typed back", () => {
  for (const language of ["en", "np"]) {
    for (const format of ["long", "%Y-%m-%d", "%Y/%m/%d", "%d-%m-%Y", "%m/%d/%Y", "%d %B %Y"]) {
      const { show, parse } = text({ language, format });

      for (const c of ["BS", "AD"]) {
        for (let s = today - 400; s < today + 400; s++) assert.equal(parse(show(s, c), c).s, s, show(s, c));
      }
    }
  }
});

test("limits written in one calendar work in the other", () => {
  assert.equal(iso(toSerial("2083-01-01", "AD"), "AD"), "2026-04-14");
  assert.equal(iso(toSerial("2026-04-14", "AD"), "AD"), "2026-04-14");
  assert.equal(iso(toSerial("AD:2026-04-14", "BS"), "BS"), "2083-01-01");
  // a holiday list in AD given to a BS field, and the other way round
  assert.equal(iso(nearSerial("2026-10-20", "BS", today), "AD"), "2026-10-20");
  assert.equal(iso(nearSerial("2083-06-03", "AD", today), "BS"), "2083-06-03");
  assert.equal(toSerial("not a date", "BS"), null);
});

test("theme colours stay readable for any brand colour", () => {
  for (const brand of ["#1f5671", "#ffff00", "#ffffff", "#000000", "#ff69b4", "#00ff00"]) {
    for (const dark of [false, true]) {
      const p = palette(brand, brand, dark);
      const surface = dark ? "#18242a" : "#ffffff";
      assert.ok(contrast(p.accent, surface) >= 4.5, `${brand} accent`);
      assert.ok(contrast(p["accent-ink"], p.accent) >= 4.5, `${brand} ink`);
      assert.ok(contrast(p.off, p.range) >= 4.5, `${brand} holiday`);
    }
  }
});

const monthsOf = (year) => Array.from({ length: 12 }, (_, i) => CALENDARS.BS.len(year, i + 1));
const swapped = (months, a, b) => months.map((d, i) => (i === a ? months[b] : i === b ? months[a] : d));

test("corrected years are used, and data that cannot be right is refused", () => {
  const usual = monthsOf(2083);
  const corrected = swapped(usual, 8, 9); // Poush 29 days, Magh 30

  try {
    useYears({ 2083: corrected });
    assert.equal(iso(toSerial("BS:2083-10-01", "BS"), "AD"), "2027-01-14");
    assert.equal(iso(toSerial("BS:2084-01-01", "BS"), "AD"), "2027-04-14");
    assert.equal(toSerial("BS:2083-09-30", "BS"), null);

    for (let s = FIRST; s <= LAST; s++) {
      const { y, m, d } = CALENDARS.BS.parts(s);
      assert.equal(CALENDARS.BS.serial(y, m, d), s);
    }

    const longer = usual.map((d, i) => (i === 7 ? d + 1 : d));

    for (const bad of [
      { 2083: usual.slice(1) },
      { 2083: [33, ...usual.slice(1)] },
      { 2101: usual },
      { 2083: longer }, // would move every date from 2084 on
      { error: "not found" },
    ]) {
      assert.throws(() => useYears(bad), /Calendar data/, JSON.stringify(bad));
      assert.deepEqual(monthsOf(2083), corrected, "the calendar stays as it was");
    }
  } finally {
    useYears({});
  }

  assert.deepEqual(monthsOf(2083), usual);
});

const { NepaliDatePicker } = picker;

test("the last final year comes from the calendar data, in every form", () => {
  const usual = NepaliDatePicker.confirmedYear;
  const corrected = swapped(monthsOf(2083), 8, 9);

  const use = (data) => {
    const { years, confirmed } = NepaliDatePicker._calendarParts(data);
    NepaliDatePicker._setYears(years, confirmed);
    return [NepaliDatePicker.confirmedYear, monthsOf(2083)[8]];
  };

  try {
    assert.deepEqual(use({ confirmed: 2084 }), [2084, 30]);
    assert.deepEqual(use({ 2083: corrected, confirmed: 2085 }), [2085, 29]);
    assert.deepEqual(use({ years: { 2083: corrected }, confirmed: 2084 }), [2084, 29]);
    for (const confirmed of [2101, 1974, "2084", 2084.5]) assert.throws(() => use({ confirmed }), /Calendar data/);
    assert.deepEqual([NepaliDatePicker.confirmedYear, monthsOf(2083)[8]], [2084, 29], "bad data changes nothing");
    assert.deepEqual(use({ 2083: corrected }), [usual, 29]);
  } finally {
    use({});
  }

  assert.deepEqual([NepaliDatePicker.confirmedYear, monthsOf(2083)[8]], [usual, 30]);
});

const wasmFile = new URL("../pkg/npdatetime_wasm_bg.wasm", import.meta.url);

test("the Rust library and the picker agree about the last final year", { skip: !existsSync(wasmFile) }, async () => {
  const wasm = await import("../pkg/npdatetime_wasm.js");
  wasm.initSync({ module: readFileSync(wasmFile) });
  const last = wasm.confirmedYear();
  assert.equal(last, NepaliDatePicker.confirmedYear);
  assert.equal(new wasm.NepaliDate(last, 12, 30).isConfirmed, true);
  assert.equal(new wasm.NepaliDate(last + 1, 1, 1).isConfirmed, false);

  try {
    assert.equal(wasm.setCalendar(JSON.stringify({ confirmed: last + 1 })), "{}");
    assert.equal(new wasm.NepaliDate(last + 1, 1, 1).isConfirmed, true);
  } finally {
    wasm.resetCalendar();
  }

  assert.equal(wasm.confirmedYear(), last);
});

test("the Rust library and the picker agree about corrected years", { skip: !existsSync(wasmFile) }, async () => {
  const wasm = await import("../pkg/npdatetime_wasm.js");
  wasm.initSync({ module: readFileSync(wasmFile) });
  const corrected = swapped(monthsOf(2083), 8, 9);
  const years = JSON.parse(wasm.setCalendar(JSON.stringify({ years: [{ year: 2083, months: corrected }] })));
  assert.deepEqual(years, { 2083: corrected });

  try {
    useYears(years);

    for (let s = toSerial("BS:2080-01-01", "BS"); s <= toSerial("BS:2086-12-30", "BS"); s++) {
      const [y, m, d] = iso(s, "AD").split("-").map(Number);
      assert.equal(wasm.NepaliDate.fromGregorian(y, m, d).toString(), iso(s, "BS"));
    }

    assert.throws(() => wasm.setCalendar('{"2083": [31]}'));
  } finally {
    useYears({});
    wasm.resetCalendar();
  }
});

test("every day is read back from its ISO date, also in the first and last AD year", () => {
  for (let day = FIRST; day <= LAST; day++) {
    for (const c of ["BS", "AD"]) assert.equal(toSerial(iso(day, c), c), day, iso(day, c));
  }

  assert.equal(toSerial("AD:2044-04-13", "AD"), null);
});

/** The Rust library as it is in the repository. */
async function library() {
  const js = new URL("../../django/npdt/static/npdt/js/pkg/", import.meta.url);
  const wasm = await import("data:text/javascript;base64," + readFileSync(new URL("npdatetime_wasm.js", js)).toString("base64"));
  wasm.initSync({ module: readFileSync(new URL("npdatetime_wasm_bg.wasm", js)) });
  return wasm;
}

test("the library gives the panchang with moments for Date", async () => {
  const { BsDate, NepaliDate, panchang } = await library();
  const day = new NepaliDate(2083, 9, 18).panchang();
  assert.deepEqual(day, panchang(2027, 1, 2));

  assert.deepEqual(
    day.tithi.map((x) => x.name),
    ["Krishna Dashami", "Krishna Ekadashi"],
  );

  assert.equal(new Date(day.sunrise).toISOString().slice(0, 16), "2027-01-02T01:09");
  assert.equal(day.lunarMonth.nameNp, "पौष");
  assert.equal(day.sankranti, null);
  assert.equal(new BsDate(5000, 1, 1).panchang().sankranti.name, "Mesh");
  assert.throws(() => panchang(2026, 2, 30));
});

test("the tithi of a day is the first of its panchang", async () => {
  const { NepaliDate } = await library();

  for (let day = FIRST; day <= LAST; day += 5) {
    const { y, m, d } = CALENDARS.BS.parts(day);
    const date = new NepaliDate(y, m, d);
    const [first] = date.panchang().tithi;
    const { index, end_time } = date.tithiDetails();
    assert.equal(first.index, index);
    const npt = new Date(first.end + 5.75 * 3600000 + 500).toISOString();
    assert.ok(Math.abs(Date.parse(npt) - Date.parse(`${end_time.replace(" ", "T")}Z`)) < 3000, `${y}-${m}-${d}`);
    date.free();
  }
});

test("the library gives the festivals of any year, and the months of the astronomical calendar", async () => {
  const { BsDate, festivals } = await library();
  const tika = festivals(2083).find((x) => x.name === "Tihar (Bhai Tika)");
  assert.deepEqual(tika, { name: "Tihar (Bhai Tika)", nameNp: "तिहार (भाई टीका)", holiday: true, bs: [2083, 7, 25], ad: [2026, 11, 11] });

  for (const year of [1, 1974, 2083, 2101, 9999]) {
    const starts = BsDate.monthStarts(year);
    assert.equal(starts.length, 13);

    for (const { bs, ad } of festivals(year, true)) {
      assert.equal(starts[bs[1] - 1] + bs[2] - 1, new Date(0).setUTCFullYear(ad[0], ad[1] - 1, ad[2]) / 86400000);
    }
  }

  assert.throws(() => festivals(10000));
});
