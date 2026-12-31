import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import * as picker from "../picker.js";

const { CALENDARS, FIRST, LAST, contrast, createText, exact, iso, nearSerial, palette, toSerial } = picker;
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
  for (const [bs, ad] of [["2082-03-32", "2025-07-16"], ["2082-04-01", "2025-07-17"], ["2082-05-01", "2025-08-17"]]) {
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
    "01 jan 2027", "jan 1, 2027", "January 1st 2027", "1-Jan-2027", "2027 jan 1", "Friday, 1 January 2027",
    "१ जनवरी २०२७", "17 poush 2083", "17 Paush, 2083", "१७ पुस २०८३", "१७ पौष २०८३", "२०८३ साल पुस १७ गते",
    "वि.सं. २०८३ पुस १७", "2083/09/17", "17/09/2083", "२०८३-०९-१७", "20830917", "2083-09-17 bs", "17 poush", "17",
    "tomorrow", "भोलि", "+1", "2027-01-01T10:30:00", "2027-01-01",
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
