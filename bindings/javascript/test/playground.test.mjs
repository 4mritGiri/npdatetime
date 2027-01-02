import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import {
  GROUPS,
  SETTINGS,
  SNIPPETS,
  TYPES,
  changed,
  docParts,
  guide,
  literal,
  optionTables,
  pickerOptions,
  snippet,
  types,
} from "../../../docs/assets/playground-code.js";

const source = (path) => readFileSync(new URL(path, import.meta.url), "utf8");

/** A value that is not the default, for every setting. */
const OTHER = {
  format: "%d/%m/%Y",
  weeklyOff: [6],
  holidayNames: { "2083-09-27": "Maghe Sankranti's day </script>" },
  minDate: "BS:2083-01-01",
  maxDate: "AD:2027-04-13",
  disabledDays: [0],
  disabledDates: ["2083-09-20"],
  closedPeriods: [
    { to: "2083-08-29", message: 'Books are "closed"' },
    { from: "2084-01-01", to: "2084-01-05" },
  ],
  tenorDays: [30, 90],
  baseField: "value_date",
  "themeOptions.brandColor": "#8a1f3c",
  "themeOptions.holidayColor": "#a14a0b",
  todayAD: "2026-12-31",
  timezone: "Asia/Kathmandu",
  calendarData: { 2083: [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30] },
};

const everything = Object.fromEntries(
  SETTINGS.map(({ key, type, default: usual, choices }) => [
    key,
    type === "check"
      ? !usual
      : type === "select"
        ? choices
            .map(([x]) => x)
            .filter((x) => x !== usual)
            .at(-1)
        : OTHER[key],
  ]),
);

test("the playground has every option of the picker, with the same defaults", () => {
  const text = /const DEFAULTS = (\{[\s\S]*?\n\});/.exec(source("../picker.js"))[1];
  const { onChange, onOpen, onClose, themeOptions, ...defaults } = new Function(`return ${text}`)();
  const ours = Object.fromEntries(SETTINGS.filter((x) => !x.key.includes(".")).map((x) => [x.key, x.default]));
  // these three are read from the input too, so they are not in DEFAULTS
  const { mode, language, theme, ...rest } = ours;
  assert.deepEqual(rest, defaults);
  assert.deepEqual([mode, language, theme], [null, "en", "auto"]);
  assert.equal(new Set(SETTINGS.map((x) => x.key)).size, GROUPS.flatMap((g) => g.settings).length);
});

test("every setting can be changed, written to its control and read back", () => {
  assert.deepEqual(changed(everything), everything);

  for (const { key, type } of SETTINGS) {
    if (TYPES[type]) assert.deepEqual(TYPES[type].read(TYPES[type].write(everything[key])), everything[key], key);
  }
});

test("a shared link cannot bring in unknown or wrong values", () => {
  const wrong = { nothing: 1, kind: "x", includeTime: "yes", weeklyOff: [9], minDate: "soon", disabledDates: "x", tenorDays: ["a"], closedPeriods: {} };
  assert.deepEqual(changed(wrong), {});
});

test("code has only what was changed", () => {
  assert.deepEqual(pickerOptions({ language: "en", kind: "date" }), {});
  assert.deepEqual(pickerOptions({ todayAD: "2026-12-31" }), {}, "today is only for trying things");
  assert.deepEqual(pickerOptions({ kind: "range", includeTime: true }), { kind: "range" });
  assert.deepEqual(pickerOptions({ "themeOptions.corners": "round" }), { themeOptions: { corners: "round" } });
});

test("there is code for every language, with and without settings", () => {
  for (const { id } of SNIPPETS) {
    for (const values of [{}, everything, { kind: "range" }, { kind: "period", mode: "BS" }, { includeTime: true }]) {
      for (const { file, code } of snippet(id, values, { version: "1.2.3" })) {
        assert.ok(file && code.trim(), id);
        assert.doesNotMatch(code, /undefined|\[object|NaN/, `${id} ${file}`);
      }
    }
  }
});

test("the copied options are the options", () => {
  const options = pickerOptions({ ...everything, kind: "date" });
  assert.deepEqual(JSON.parse(literal(options, "json")), JSON.parse(JSON.stringify(options)));
  assert.deepEqual(new Function(`return ${literal(options, "js")}`)(), options);
  assert.doesNotMatch(literal(options, "js"), /<\/script/);
  const html = snippet("html", { ...everything, kind: "date" })[0].code;
  const attribute = /data-npdate-config='([^']*)'/.exec(html)[1].replace(/&#39;/g, "'").replace(/&amp;/g, "&");
  assert.deepEqual(JSON.parse(attribute), JSON.parse(JSON.stringify(options)));
});

test("names of Django options exist in the widget", () => {
  const widgets = source("../../django/npdt/widgets.py");

  const names = (id) =>
    snippet(id, { ...everything, kind: "date" })
      .filter((x) => x.file.endsWith(".py"))
      .flatMap((x) => [...x.code.matchAll(/^ {4,12}"?([a-z_]+)"?(?:=|: )/gm)].map((m) => m[1]));

  const used = [...new Set([...names("django"), ...names("django-project")])].filter(
    (x) => !["widget_kwargs", "date", "position"].includes(x), // position goes to picker.js as it is
  );

  assert.ok(used.length > 30, used.join());
  for (const name of used) assert.ok(new RegExp(`["' ]${name}["'=:]`).test(widgets), name);
});

test("llms.txt is up to date (npm run llms)", () => {
  for (const path of ["../llms.txt", "../../../docs/llms.txt"]) assert.ok(source(path) === guide(), path);
  assert.ok(source("../../../docs/includes/options.md") === optionTables(), "docs/includes/options.md");
  assert.ok(source("../picker.d.ts") === types(), "picker.d.ts");
  for (const [name, text] of Object.entries(docParts())) assert.ok(source(`../../../docs/includes/${name}`) === text, name);
  for (const { key } of SETTINGS) assert.ok(guide().includes(`| ${key} |`), key);
});
