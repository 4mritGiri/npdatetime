/**
 * The playground's settings, and the code to copy for each language and framework.
 * No page is needed here, so test/playground.test.mjs can check it in Node.
 */

/* ------------------------------------------------------------------ */
/* Settings                                                            */
/* ------------------------------------------------------------------ */

const DATE = /^(?:(?:BS|AD):)?\d{4}-\d{1,2}-\d{1,2}$/i;

const date = (text) => {
  if (!DATE.test(text)) throw new Error(`"${text}" is not a date such as 2083-01-01 or AD:2026-04-14`);
  return text;
};

const lines = (text) =>
  text
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

const columns = (line) => line.split("|").map((part) => part.trim());

/** How a value is read from, and written to, a text control. */
export const TYPES = {
  text: { read: (text) => text, write: (value) => value },
  color: { read: (text) => text, write: (value) => value },
  date: { read: date, write: (value) => value },
  dates: {
    read: (text) =>
      text
        .split(/[\s,]+/)
        .filter(Boolean)
        .map(date),
    write: (value) => value.join("\n"),
  },
  numbers: {
    read: (text) =>
      text
        .split(/[\s,]+/)
        .filter(Boolean)
        .map((item) => {
          if (!/^-?\d{1,5}$/.test(item)) throw new Error(`"${item}" is not a number of days`);
          return Number(item);
        }),
    write: (value) => value.join(", "),
  },
  periods: {
    read: (text) =>
      lines(text).map((line) => {
        const [from, to, message] = columns(line);
        if (!from && !to) throw new Error("Give a first date, a last date or both");
        return { ...(from && { from: date(from) }), ...(to && { to: date(to) }), ...(message && { message }) };
      }),
    write: (value) => value.map((p) => [p.from, p.to, p.message].map((x) => x || "").join(" | ")).join("\n"),
  },
  names: {
    read: (text) =>
      Object.fromEntries(
        lines(text).map((line) => {
          const [day, name] = columns(line);
          if (!name) throw new Error(`Write a name after ${day} |`);
          return [date(day), name];
        }),
      ),
    write: (value) =>
      Object.entries(value)
        .map((pair) => pair.join(" | "))
        .join("\n"),
  },
  json: {
    read(text) {
      const data = JSON.parse(text);
      if (!data || typeof data !== "object") throw new Error("Give a JSON object or list");
      return data;
    },
    write: (value) => JSON.stringify(value),
  },
};

const s = (key, label, type, fallback, more = {}) => ({ key, label, type, default: fallback, ...more });
const select = (key, label, fallback, choices, more) => s(key, label, "select", fallback, { choices, ...more });
const check = (key, label, fallback, more) => s(key, label, "check", fallback, more);

/** Every option of picker.js. A test compares the keys and defaults with the picker's own. */
export const GROUPS = [
  {
    title: "Kind of field",
    settings: [
      select("kind", "Kind of field", "date", [
        ["date", "One date"],
        ["range", "Date range"],
        ["period", "Fiscal period"],
      ]),
      select("mode", "Calendar of the submitted value", null, [
        [null, "AD, picker shows BS first"],
        ["BS", "BS"],
        ["AD", "AD"],
      ]),
      select("calendars", "Calendars", "both", [
        ["both", "BS and AD"],
        ["bs", "BS only"],
        ["ad", "AD only"],
      ]),
      select("displayCalendar", "Calendar shown first", null, [
        [null, "Follow the submitted value"],
        ["BS", "BS"],
        ["AD", "AD"],
      ]),
      check("includeTime", "Hours and minutes", false, { help: "For one date only" }),
    ],
  },
  {
    title: "Input",
    settings: [
      select("language", "Language", "en", [
        ["en", "English"],
        ["np", "नेपाली"],
      ]),
      select("digits", "Digits", "auto", [
        ["auto", "Follow language"],
        ["latin", "Always 0-9"],
      ]),
      s("format", "Date format", "text", "long", {
        suggestions: ["long", "%Y-%m-%d", "%Y/%m/%d", "%d/%m/%Y", "%m/%d/%Y", "%d %B %Y", "%A, %-d %B %Y"],
        help: "long, or a pattern of %Y %m %d %B %b %A",
      }),
      select("inputShows", "Input shows", "one", [
        ["one", "One date"],
        ["both", "Both dates"],
      ]),
      check("showFiscalQuarter", "Weekday and fiscal quarter under the field", true),
      check("showPlaceholder", "Example date as placeholder", true),
      check("showHint", "Example date under an empty field", true, { help: "When the placeholder does not show one" }),
      check("showInputToday", "Today inside an empty field", true),
    ],
  },
  {
    title: "Calendar",
    settings: [
      select("dayBoxShows", "Day box shows", "one", [
        ["one", "One date"],
        ["both", "Both dates"],
      ]),
      check("showCalendarSwitch", "BS/AD switch", false),
      select("headerOrder", "Calendar heading", "year-month", [
        ["year-month", "Year, then month"],
        ["month-year", "Month, then year"],
      ]),
      select("weekStart", "Week starts", 0, [
        [0, "Sunday"],
        [1, "Monday"],
        [6, "Saturday"],
      ]),
      s("weeklyOff", "Weekly off", "days", [0, 6]),
      check("showNeighbourDays", "Days of the months before and after", true),
      check("showHolidays", "Mark holidays", true),
      s("holidayNames", "Holidays", "names", {}, { rows: 2, placeholder: "2083-09-27 | Maghe Sankranti" }),
      check("showTithi", "Tithi beside a date", false),
      check("showTodayButton", "Today button", true),
      check("showClearButton", "Clear button", true),
      check("closeOnSelect", "Close after a day is chosen", true),
      select("position", "Calendar opens", "auto", [
        ["auto", "Where there is room"],
        ["top", "Above, if it fits"],
      ]),
    ],
  },
  {
    title: "Allowed dates",
    settings: [
      s("minDate", "First date", "date", null, { placeholder: "BS:2083-01-01" }),
      s("maxDate", "Last date", "date", null, { placeholder: "AD:2027-04-13" }),
      check("disablePastDates", "No past dates", false),
      check("disableFutureDates", "No future dates", false),
      check("disableWeekends", "No weekly off days", false),
      s("disabledDays", "Blocked weekdays", "days", []),
      s("disabledDates", "Blocked dates", "dates", [], { rows: 2, placeholder: "2083-09-20" }),
      s("closedPeriods", "Closed periods", "periods", [], {
        rows: 2,
        placeholder: "from | to | message",
        help: "Leave from or to empty for no limit",
      }),
      select("onDateDisabled", "A date that is not allowed", "prevent", [
        ["prevent", "Is refused"],
        ["warn", "Gives a warning"],
      ]),
      check("warnNonWorking", "Warn on a holiday or weekly off", false),
      check("warnUnconfirmed", "Warn when the BS year is not final yet", false, { help: "For maturity dates and contracts" }),
      check("knownDate", "Known date, such as a date of birth", false),
      s("tenorDays", "Tenor buttons, in days", "numbers", [], { placeholder: "30, 90, 180" }),
      s("baseField", "Count from the field named", "text", null, { placeholder: "value_date" }),
    ],
  },
  {
    title: "Look",
    settings: [
      select("theme", "Theme", "auto", [
        ["auto", "Follow the page"],
        ["light", "Light"],
        ["dark", "Dark"],
        ["system", "Follow the device"],
        ["admin", "Django admin"],
      ]),
      select("density", "Density", "comfortable", [
        ["comfortable", "Comfortable"],
        ["compact", "Compact"],
      ]),
      s("themeOptions.brandColor", "Brand colour", "color", null, { shown: "#1f5671" }),
      s("themeOptions.holidayColor", "Holiday colour", "color", null, { shown: "#a92b1d" }),
      select("themeOptions.corners", "Corners", "slight", [
        ["slight", "Slight"],
        ["square", "Square"],
        ["round", "Round"],
      ]),
      select("themeOptions.selectedDay", "Selected day", "box", [
        ["box", "Box"],
        ["pill", "Pill"],
      ]),
      select("themeOptions.monthYearStyle", "Month and year", "boxed", [
        ["boxed", "Boxed"],
        ["filled", "Filled"],
        ["plain", "Plain"],
      ]),
      select("themeOptions.shadow", "Shadow", "soft", [
        ["soft", "Soft"],
        ["strong", "Strong"],
        ["none", "None"],
      ]),
    ],
  },
  {
    title: "Today and calendar data",
    settings: [
      s("todayAD", "Pretend today is", "date", null, {
        placeholder: "2026-12-31",
        help: "An AD date, for trying things here. It is not in the copied code",
        testOnly: true,
      }),
      s("timezone", "Time zone", "text", null, { suggestions: ["Asia/Kathmandu", "UTC"], placeholder: "The browser's" }),
      s("calendarData", "Corrected BS month lengths", "json", null, {
        rows: 3,
        placeholder: '{"2083": [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30]}',
        help: "For the whole page",
      }),
    ],
  },
];

export const SETTINGS = GROUPS.flatMap((group) => group.settings);

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

/** Only the values that differ from the defaults, for settings that exist. */
export function changed(values) {
  return Object.fromEntries(
    SETTINGS.filter(({ key, type, choices, default: usual }) => {
      if (!Object.hasOwn(values, key) || same(values[key], usual)) return false;
      if (type === "select") return choices.some(([value]) => value === values[key]);
      if (type === "check") return typeof values[key] === "boolean";
      if (type === "days") return Array.isArray(values[key]) && values[key].every((d) => Number.isInteger(d) && d >= 0 && d < 7);

      try {
        // a shared link can hold anything: what the control could not hold is left out
        return same(TYPES[type].read(TYPES[type].write(values[key])), values[key]);
      } catch {
        return false;
      }
    }).map(({ key }) => [key, values[key]]),
  );
}

/** Options for picker.js, without defaults and without what has no effect. */
export function pickerOptions(values, { forCode = true } = {}) {
  const options = {};

  for (const [path, value] of Object.entries(changed(values))) {
    if (forCode && SETTINGS.find((x) => x.key === path).testOnly) continue;
    const [key, part] = path.split(".");
    if (part) (options[key] ??= {})[part] = value;
    else options[key] = value;
  }

  if (options.kind) delete options.includeTime; // ranges and periods have no time
  return options;
}

/* ------------------------------------------------------------------ */
/* Writing values in each language                                     */
/* ------------------------------------------------------------------ */

const quote = (text) => JSON.stringify(text);

const STYLES = {
  js: {
    string: (text) => quote(text).replace(/<\//g, "<\\/"), // may stand inside <script>
    key: (key) => (/^[A-Za-z_$][\w$]*$/.test(key) ? key : quote(key)),
    object: "{}",
    pair: ": ",
    words: {},
  },
  json: { string: quote, key: quote, object: "{}", pair: ": ", words: {} },
  python: { string: quote, key: quote, object: "{}", pair: ": ", words: { true: "True", false: "False", null: "None" } },
  php: {
    string: (text) => `'${text.replace(/[\\']/g, "\\$&")}'`,
    key: (key) => STYLES.php.string(key),
    object: "[]",
    pair: " => ",
    words: {},
  },
};

/** `value` as source code. Short lists stay on one line; `tab` is one level of indent. */
export function literal(value, language, { indent = "", tab = language === "js" || language === "json" ? "  " : "    " } = {}) {
  const style = STYLES[language];
  if (typeof value === "string") return style.string(value);
  if (value === null || typeof value !== "object") return style.words[value] ?? String(value);
  const inner = indent + tab;
  const write = (x) => literal(x, language, { indent: inner, tab });
  const list = Array.isArray(value);
  const items = list ? value.map(write) : Object.entries(value).map(([k, x]) => style.key(k) + style.pair + write(x));
  const [open, close] = list ? "[]" : style.object;
  if (!items.length) return open + close;
  const line = items.join(", ");
  const nested = (list ? value : Object.values(value)).some((x) => x && typeof x === "object");

  if (!line.includes("\n") && line.length < 72 && (list || (indent && !nested))) {
    return list || language === "php" || language === "python" ? open + line + close : `${open} ${line} ${close}`;
  }

  const comma = language === "json" ? "" : ",";
  return `${open}\n${items.map((item) => inner + item).join(",\n")}${comma}\n${indent}${close}`;
}

const attribute = (text) => text.replace(/&/g, "&amp;").replace(/'/g, "&#39;");

/* ------------------------------------------------------------------ */
/* Show the picker                                                     */
/* ------------------------------------------------------------------ */

const PACKAGE = "@4mritgiri/npdatetime";
const NPM = { file: "Terminal", code: `npm install ${PACKAGE}` };
const cdn = (version) => `https://cdn.jsdelivr.net/npm/${PACKAGE}${version ? `@${version}` : ""}`;
const assets = (version) => `<link rel="stylesheet" href="${cdn(version)}/picker.css">\n<script type="module" src="${cdn(version)}/picker.js"></script>`;
const isRange = (options) => Boolean(options.kind);

/** The field of a page that a server writes. `value` is the template's code for the value to show again. */
const field = (options, config, value, indent = "") =>
  [
    isRange(options) && '<!-- The value is "start to end". -->',
    '<label for="date">Date</label>',
    `<input id="date" name="date" ${value} data-npdate`,
    `  data-npdate-config=${config}>`,
  ]
    .filter(Boolean)
    .map((line) => indent + line)
    .join("\n");

function html(options, { version }) {
  const config = attribute(JSON.stringify(options));
  const set = Object.keys(options).length ? `\n    data-npdate-config='${config}'` : "";

  const field = isRange(options)
    ? `<div data-npdate-range>
  <input name="start_date" aria-label="Period" data-npdate${set}>
  <input name="end_date" aria-label="End date" data-npdate-end>
</div>`
    : `<label for="date">Date</label>
<input id="date" name="date" data-npdate${set.replace("\n    ", "\n  ")}>`;

  return [{ file: "page.html", code: `${assets(version)}\n\n${field}` }];
}

function javascript(options) {
  const range = isRange(options);
  const all = range ? { ...options, endInput: "#end-date" } : options;
  const body = literal(all, "js");
  const settings = body === "{}" ? "{\n" : `${body.slice(0, -2)}\n`;
  return [
    NPM,
    {
      file: "page.html",
      code: range
        ? '<input id="start-date" name="start_date" aria-label="Period">\n<input id="end-date" name="end_date" aria-label="End date">'
        : '<label for="date">Date</label>\n<input id="date" name="date">',
    },
    {
      file: "date.js",
      code: `import NepaliDatePicker from "${PACKAGE}";
import "${PACKAGE}/picker.css";

const picker = new NepaliDatePicker("${range ? "#start-date" : "#date"}", ${settings}  onChange(value, picker) {
    ${range ? "// value is {start, end} or null" : "// value is a date object or null"}
    console.log(picker.input.value${range ? ", picker.endInput.value" : ""});
  },
});`,
    },
  ];
}

const oneInput = (options, mark) => (isRange(options) ? `${mark} The value is "start to end".\n` : "");

function react(options) {
  return [
    NPM,
    {
      file: "DateField.jsx",
      code: `"use client"; // for Next.js

import { useEffect, useLayoutEffect, useRef } from "react";
import NepaliDatePicker from "${PACKAGE}";
import "${PACKAGE}/picker.css";

const options = ${literal(options, "js")};

${oneInput(options, "//")}export function DateField({ name, defaultValue = "", onChange }) {
  const input = useRef(null);
  const latest = useRef(onChange);
  useEffect(() => {
    latest.current = onChange;
  });

  useLayoutEffect(() => {
    const element = input.current;
    const picker = new NepaliDatePicker(element, {
      ...options,
      onChange: () => latest.current?.(element.value),
    });
    return () => picker.destroy();
  }, []);

  // The picker wraps the input, so the input needs a parent of its own.
  return (
    <div>
      <input ref={input} name={name} defaultValue={defaultValue} aria-label="Date" />
    </div>
  );
}`,
    },
  ];
}

function vue(options) {
  return [
    NPM,
    {
      file: "DateField.vue",
      code: `<script setup>
import { onBeforeUnmount, onMounted, ref, watch } from "vue";
import NepaliDatePicker from "${PACKAGE}";
import "${PACKAGE}/picker.css";

const options = ${literal(options, "js")};

defineProps({ name: String });
${oneInput(options, "//")}const model = defineModel({ type: String, default: "" });
const input = ref(null);
let picker;

onMounted(() => {
  const element = input.value;
  element.value = model.value;
  picker = new NepaliDatePicker(element, {
    ...options,
    onChange: () => (model.value = element.value),
  });
});
watch(model, (value) => {
  if (input.value.value !== value) picker.setValue(value);
});
onBeforeUnmount(() => picker.destroy());
</script>

<template>
  <!-- The picker wraps the input, so the input needs a parent of its own. -->
  <div><input ref="input" :name="name" aria-label="Date"></div>
</template>`,
    },
  ];
}

function angular(options) {
  return [
    NPM,
    { file: "src/styles.css", code: `@import "${PACKAGE}/picker.css";` },
    {
      file: "date-field.ts",
      code: `import { Component, ElementRef, OnDestroy, afterNextRender, forwardRef, input, viewChild } from "@angular/core";
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from "@angular/forms";
import NepaliDatePicker, { NepaliDatePickerOptions } from "${PACKAGE}";

const options: NepaliDatePickerOptions = ${literal(options, "js")};

${oneInput(options, "//")}@Component({
  selector: "app-date-field",
  // The picker wraps the input, so the input needs a parent of its own.
  template: \`<div (focusout)="touched()"><input #field [attr.name]="name()" aria-label="Date"></div>\`,
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => DateField), multi: true }],
})
export class DateField implements ControlValueAccessor, OnDestroy {
  readonly name = input<string>();
  private readonly field = viewChild.required<ElementRef<HTMLInputElement>>("field");
  private picker?: NepaliDatePicker;
  private value = "";
  private disabled = false;
  private changed = (_value: string) => {};
  protected touched = () => {};

  constructor() {
    // only in the browser, so that it also works with server-side rendering
    afterNextRender(() => {
      const element = this.field().nativeElement;
      element.value = this.value;
      element.disabled = this.disabled;
      this.picker = new NepaliDatePicker(element, {
        ...options,
        onChange: () => this.changed((this.value = element.value)),
      });
    });
  }

  writeValue(value: string | null) {
    this.value = value ?? "";
    this.picker?.setValue(this.value);
  }
  registerOnChange(changed: (value: string) => void) {
    this.changed = changed;
  }
  registerOnTouched(touched: () => void) {
    this.touched = touched;
  }
  setDisabledState(disabled: boolean) {
    this.disabled = disabled;
    if (this.picker) this.picker.input.disabled = disabled;
  }
  ngOnDestroy() {
    this.picker?.destroy();
  }
}`,
    },
    ...(options.showTithi || options.calendarData
      ? [
          {
            file: "angular.json",
            code: `// In "build", "options": the tithi and your own calendar need this file, which Angular does not copy by itself.
"assets": [
  { "glob": "**/*", "input": "public" },
  { "glob": "*.wasm", "input": "node_modules/${PACKAGE}/pkg" }
]`,
          },
        ]
      : []),
    {
      file: "form.ts",
      code: `import { Component } from "@angular/core";
import { FormControl, ReactiveFormsModule } from "@angular/forms";
import { DateField } from "./date-field";

@Component({
  selector: "app-form",
  imports: [DateField, ReactiveFormsModule],
  template: \`<app-date-field name="date" [formControl]="date" />\`,
})
export class Form {
  // works in a FormGroup and with [(ngModel)] too
  readonly date = new FormControl("", { nonNullable: true });
}`,
    },
  ];
}

function svelte(options) {
  return [
    NPM,
    {
      file: "DateField.svelte",
      code: `<script>
  import { onMount } from "svelte";
  import NepaliDatePicker from "${PACKAGE}";
  import "${PACKAGE}/picker.css";

  const options = ${literal(options, "js", { indent: "  " })};

${oneInput(options, "  //")}  let { name, value = $bindable("") } = $props();
  let input;
  let picker;

  onMount(() => {
    input.value = value;
    picker = new NepaliDatePicker(input, {
      ...options,
      onChange: () => (value = input.value),
    });
    return () => picker.destroy();
  });
  $effect(() => {
    const wanted = value;
    if (picker && input.value !== wanted) picker.setValue(wanted);
  });
</script>

<!-- The picker wraps the input, so the input needs a parent of its own. -->
<div><input bind:this={input} {name} aria-label="Date"></div>`,
    },
  ];
}

/** Options whose name in Django is not the same words with underscores. */
const DJANGO_NAMES = { timezone: "timezone_name" };
/** Passed on to picker.js as they are. */
const DJANGO_RAW = ["holidayNames", "position"];
/** Kept in settings.py, for the whole project. */
const DJANGO_SETTINGS = ["themeOptions", "calendarData"];

/** What NPDT_DEFAULTS takes. */
const DJANGO_DEFAULTS = (
  "calendars displayCalendar inputShows dayBoxShows showCalendarSwitch headerOrder digits showFiscalQuarter showHint " +
  "showPlaceholder showInputToday weekStart weeklyOff showNeighbourDays closeOnSelect density disableFutureDates " +
  "closedPeriods warnNonWorking warnUnconfirmed knownDate tenorDays baseField language format theme showTodayButton " +
  "showClearButton showHolidays"
).split(" ");

const snake = (name) => DJANGO_NAMES[name] || name.replace(/[A-Z]/g, (letter) => `_${letter.toLowerCase()}`);

const pythonPeriods = (periods, indent) =>
  `[\n${periods
    .map((p) => `${indent}    (${[p.from ?? null, p.to ?? null, p.message ?? "This period is closed"].map((x) => literal(x, "python")).join(", ")}),`)
    .join("\n")}\n${indent}]`;

/** {option: value} as Python lines, for a dict. */
function pythonDict(options, indent) {
  const inner = `${indent}    `;

  const rows = Object.entries(options).map(([key, value]) => {
    const text = key === "closedPeriods" ? pythonPeriods(value, inner) : literal(value, "python", { indent: inner });
    return `${inner}${quote(DJANGO_RAW.includes(key) ? key : snake(key))}: ${text},`;
  });

  return rows.length ? `{\n${rows.join("\n")}\n${indent}}` : "{}";
}

const only = (options, test) => Object.fromEntries(Object.entries(options).filter(([key]) => test(key)));

function djangoSettings(options, { everything = true } = {}) {
  const defaults = only(options, (key) => DJANGO_DEFAULTS.includes(key));
  const parts = [];
  if (everything && Object.keys(defaults).length) parts.push(`NPDT_DEFAULTS = ${pythonDict(defaults, "")}`);
  if (options.themeOptions) parts.push(`NPDT_THEME = ${pythonDict(options.themeOptions, "")}`);
  if (options.calendarData) parts.push(`NPDT_CALENDAR = ${literal(options.calendarData, "python")}`);
  return parts.join("\n\n");
}

const PIP = { file: "Terminal", code: "pip install django-npdt" };
const APPS = 'INSTALLED_APPS += ["npdt"]';

const djangoField = (options) => (isRange(options) ? "NepaliDateRangeField" : options.includeTime ? "NepaliDateTimeField" : "NepaliDateField");

function django(options) {
  const range = isRange(options);
  const field = djangoField(options);
  const direct = [];
  const rest = only(options, (key) => !["mode", "language", "includeTime", ...DJANGO_SETTINGS].includes(key));
  if (range || options.includeTime) {
    // These two fields have a calendar of their own by default.
    direct.push(`mode=${quote(options.mode || "AD")}`);
    if (!options.mode) rest.displayCalendar ??= "BS";
  } else if (options.mode) direct.push(`mode=${quote(options.mode)}`);
  if (options.language) direct.push(`language=${quote(options.language)}`);

  if (options.includeTime && rest.timezone) {
    direct.push(`timezone_name=${quote(rest.timezone)}`);
    delete rest.timezone;
  }

  if (Object.keys(rest).length) direct.push(`widget_kwargs=${pythonDict(rest, "        ")}`);
  const call = direct.length ? `${field}(\n${direct.map((x) => `        ${x},`).join("\n")}\n    )` : `${field}()`;
  const settings = djangoSettings(options, { everything: false });
  return [
    PIP,
    { file: "settings.py", code: settings ? `${APPS}\n\n${settings}` : APPS },
    {
      file: "forms.py",
      code: `from django import forms
from npdt.forms import ${field}


class DateForm(forms.Form):
    ${range ? "period" : "date"} = ${call}`,
    },
    {
      file: "template.html",
      code: `{{ form.media }}
<form method="post">
  {% csrf_token %}
  {{ form.as_p }}
  <button>Save</button>
</form>`,
    },
  ];
}

function djangoProject(options) {
  const settings = djangoSettings(options);
  const rest = Object.keys(only(options, (key) => !DJANGO_DEFAULTS.includes(key) && !DJANGO_SETTINGS.includes(key)));
  const note = rest.length ? `\n\n# For a single field only, see the Django form: ${rest.map(snake).join(", ")}` : "";
  return [PIP, { file: "settings.py", code: `${APPS}${settings ? `\n\n${settings}` : ""}${note}` }];
}

function php(options, { version }) {
  return [
    {
      file: "page.php",
      code: `<?php
$picker = ${literal(options, "php")};
?>
${assets(version)}

${isRange(options) ? '<!-- The value is "start to end". -->\n' : ""}<label for="date">Date</label>
<input id="date" name="date" data-npdate
  data-npdate-config="<?= htmlspecialchars(json_encode($picker, JSON_THROW_ON_ERROR)) ?>">`,
    },
  ];
}

function symfony(options, { version }) {
  return [
    { file: "templates/base.html.twig", code: assets(version) },
    {
      file: "src/Form/DateFormType.php",
      code: `<?php

namespace App\\Form;

use Symfony\\Component\\Form\\AbstractType;
use Symfony\\Component\\Form\\Extension\\Core\\Type\\TextType;
use Symfony\\Component\\Form\\FormBuilderInterface;

final class DateFormType extends AbstractType
{
    public function buildForm(FormBuilderInterface $builder, array $options): void
    {
        $picker = ${literal(options, "php", { indent: "        " })};

${isRange(options) ? '        // The value is "start to end".\n' : ""}        $builder->add('date', TextType::class, [
            'attr' => [
                'data-npdate' => '',
                'data-npdate-config' => json_encode($picker, JSON_THROW_ON_ERROR),
            ],
        ]);
    }
}`,
    },
  ];
}

function laravel(options, { version }) {
  return [
    {
      file: "resources/views/form.blade.php",
      code: `@php
$picker = ${literal(options, "php")};
@endphp
${assets(version)}

<form method="post">
    @csrf
${field(options, '"{{ json_encode($picker) }}"', `value="{{ old('date') }}"`, "    ")}
    @error('date') <p>{{ $message }}</p> @enderror
    <button>Save</button>
</form>`,
    },
    {
      file: "routes/web.php",
      code: `<?php

use Illuminate\\Http\\Request;
use Illuminate\\Support\\Facades\\Route;

Route::view('/form', 'form');
Route::post('/form', function (Request $request) {
    // Text the picker refused starts with "? ", so this rule refuses it too.
    $data = $request->validate(['date' => ['required', 'regex:${submitted(options)}']]);

    return $data['date'];
});`,
    },
  ];
}

/** What a right value looks like, as a regular expression. */
function submitted(options) {
  const day = "\\d{4}-\\d{2}-\\d{2}";
  return `/^${day}${isRange(options) ? ` to ${day}` : options.includeTime ? " \\d{2}:\\d{2}" : ""}$/`;
}

/** An AD date alone is something every server language reads by itself. */
const isPlainDate = (options) => !isBs(options) && !isRange(options) && !options.includeTime;

function spring(options, { version }) {
  const plain = isPlainDate(options);
  return [
    {
      file: "src/main/resources/templates/form.html",
      code: `<!DOCTYPE html>
<html xmlns:th="http://www.thymeleaf.org">
<head>
  <title>Form</title>
  ${assets(version).replace("\n", "\n  ")}
</head>
<body>
<form method="post" th:action="@{/form}">
${field(options, `'${attribute(JSON.stringify(options))}'`, 'th:value="${date}"', "  ")}
  <button>Save</button>
</form>
</body>
</html>`,
    },
    {
      file: "FormController.java",
      code: `${plain ? "import java.time.LocalDate;\nimport org.springframework.format.annotation.DateTimeFormat;\n" : ""}import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestParam;

@Controller
class FormController {
    @GetMapping("/form")
    String show() {
        return "form";
    }

    @PostMapping("/form")
    String save(@RequestParam("date") ${plain ? "@DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate" : "String"} date, Model model) {
${plain ? "" : '        // To check and read it, see Java under "Read the value".\n'}        model.addAttribute("date", date);
        return "form";
    }
}`,
    },
  ];
}

function aspnet(options, { version }) {
  const plain = isPlainDate(options);

  const html = `${assets(version)}

<form method="post">
${field(options, `'${attribute(JSON.stringify(options))}'`, 'value="VALUE"', "    ")}
    <button>Save</button>
</form>`;

  return [
    {
      file: "Pages/Form.cshtml",
      // @ starts code in Razor, so every @ of the page itself is written twice
      code: `@page
@model FormModel

${html.replace(/@/g, "@@").replace("VALUE", plain ? '@Model.Date?.ToString("yyyy-MM-dd")' : "@Model.Date")}`,
    },
    {
      file: "Pages/Form.cshtml.cs",
      code: `using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.RazorPages;

public class FormModel : PageModel
{
    [BindProperty]
    public ${plain ? "DateOnly" : "string"}? Date { get; set; }

    public IActionResult OnPost()
    {
${plain ? "" : '        // To check and read it, see C# under "Read the value".\n'}        return Page();
    }
}`,
    },
  ];
}

function flask(options, { version }) {
  return [
    {
      file: "app.py",
      code: `from flask import Flask, render_template, request

app = Flask(__name__)
PICKER = ${literal(options, "python")}


@app.route("/form", methods=["GET", "POST"])
def form():
    # To check and read it, see Python under "Read the value".
    return render_template("form.html", picker=PICKER, date=request.form.get("date", ""))`,
    },
    {
      file: "templates/form.html",
      code: `${assets(version)}

<form method="post">
${field(options, "'{{ picker | tojson }}'", 'value="{{ date }}"', "  ")}
  <button>Save</button>
</form>`,
    },
  ];
}

/* ------------------------------------------------------------------ */
/* Read the submitted value                                            */
/* ------------------------------------------------------------------ */

/** What the libraries start from. A range is "start to end"; a time is left out. */
const isBs = (options) => options.mode === "BS";

function python(options, { value }) {
  const data = options.calendarData;
  return [
    { file: "Terminal", code: "pip install npdatetime" },
    {
      file: "dates.py",
      code: `${data ? "import npdatetime\n" : ""}from npdatetime import NepaliDate
${data ? `\nnpdatetime.set_calendar(${quote(JSON.stringify(data))})\n` : ""}
value = ${quote(value)}  # what the form sent, in ${isBs(options) ? "BS" : "AD"}
for text in value.split(" to "):
    year, month, day = map(int, text[:10].split("-"))
    date = NepaliDate${isBs(options) ? "" : ".from_gregorian"}(year, month, day)
    print("BS", date, "AD", date.to_gregorian())
    print(date.format("%d %B %Y"), date.fiscal_year, date.fiscal_quarter)`,
    },
  ];
}

function rust(options, { value }) {
  const data = options.calendarData;
  return [
    { file: "Terminal", code: `cargo add npdatetime${data ? " --features serde" : ""}` },
    {
      file: "src/main.rs",
      code: `use npdatetime::prelude::*;
${data ? "use npdatetime::{Calendar, set_calendar};\n" : ""}
fn main() -> Result<()> {
${data ? `    set_calendar(Calendar::from_json(r#"${JSON.stringify(data)}"#)?);\n\n` : ""}    let value = ${quote(value)}; // what the form sent, in ${isBs(options) ? "BS" : "AD"}
    for text in value.split(" to ") {
        let parts: Vec<i32> = text[..10].split('-').map(|x| x.parse().expect("YYYY-MM-DD")).collect();
        let date = NepaliDate::${isBs(options) ? "new" : "from_gregorian"}(parts[0], parts[1] as u8, parts[2] as u8)?;
        println!("BS {} AD {:?}", date, date.to_gregorian()?);
        println!("{} {} Q{}", date.format("%d %B %Y"), date.fiscal_year(), date.fiscal_quarter());
    }
    Ok(())
}`,
    },
  ];
}

function wasm(options, { value }) {
  const data = options.calendarData;
  return [
    NPM,
    {
      file: "dates.js",
      code: `import init, { NepaliDate${data ? ", setCalendar" : ""} } from "${PACKAGE}/pkg/npdatetime_wasm.js";

await init();
${data ? `setCalendar(JSON.stringify(${literal(data, "js")}));\n` : ""}
const value = ${quote(value)}; // what the form sent, in ${isBs(options) ? "BS" : "AD"}
for (const text of value.split(" to ")) {
  const [year, month, day] = text.slice(0, 10).split("-").map(Number);
  const date = ${isBs(options) ? "new NepaliDate" : "NepaliDate.fromGregorian"}(year, month, day);
  console.log("BS", date.toString(), "AD", date.toGregorian().join("-"));
  console.log(date.format("%d %B %Y"), date.fiscalYear, date.fiscalQuarter);
}`,
    },
  ];
}

function phpLibrary(options, { value }) {
  return [
    {
      file: "dates.php",
      code: `<?php
// Needs the npdatetime PHP extension, see bindings/php.

$value = ${literal(value, "php")}; // what the form sent, in ${isBs(options) ? "BS" : "AD"}
foreach (explode(' to ', $value) as $text) {
    [$year, $month, $day] = array_map('intval', explode('-', substr($text, 0, 10)));
    $date = ${isBs(options) ? "new NepaliDate" : "NepaliDate::from_gregorian"}($year, $month, $day);
    echo 'BS ', $date, ' AD ', implode('-', $date->to_gregorian()), PHP_EOL;
    echo $date->format('%d %B %Y'), PHP_EOL;
}`,
    },
  ];
}

const BUILD = (folder) => `# Not on a package server yet. Build it once, with Rust: see bindings/${folder}
git clone https://github.com/4mritGiri/npdatetime
npdatetime/bindings/c/build.sh`;

/** JSON with month lengths as a string of Java, C#, Go and Dart. */
const calendarText = (options) => quote(JSON.stringify(options.calendarData));

function java(options, { value, version }) {
  const data = options.calendarData;
  return [
    { file: "Terminal", code: `${BUILD("java")}\nmvn -f npdatetime/bindings/java install` },
    {
      file: "pom.xml",
      code: `<dependency>
  <groupId>io.github.4mritgiri</groupId>
  <artifactId>npdatetime</artifactId>
  <version>${version || "VERSION"}</version>
</dependency>`,
    },
    {
      file: "Dates.java",
      code: `${isBs(options) ? "" : "import java.time.LocalDate;\n"}import npdatetime.NepaliDate;

class Dates {
    public static void main(String[] args) {
${data ? `        NepaliDate.setCalendar(${calendarText(options)});\n` : ""}        String value = ${quote(value)}; // what the form sent, in ${isBs(options) ? "BS" : "AD"}
        for (String text : value.split(" to ")) {
            String day = text.substring(0, 10);
            NepaliDate date = ${isBs(options) ? "NepaliDate.parse(day)" : "NepaliDate.from(LocalDate.parse(day))"};
            System.out.println("BS " + date + " AD " + date.toLocalDate());
            System.out.println(date.format("%d %B %Y") + " " + date.getFiscalYear() + " " + date.getFiscalQuarter());
        }
    }
}`,
    },
  ];
}

function kotlin(options, { value, version }) {
  const data = options.calendarData;
  return [
    java(options, { value, version })[0],
    {
      file: "build.gradle.kts",
      code: `repositories { mavenLocal() }\ndependencies { implementation("io.github.4mritgiri:npdatetime:${version || "VERSION"}") }`,
    },
    {
      file: "Dates.kt",
      code: `${isBs(options) ? "" : "import java.time.LocalDate\n"}import npdatetime.NepaliDate

fun main() {
${data ? `    NepaliDate.setCalendar(${calendarText(options)})\n` : ""}    val value = ${quote(value)} // what the form sent, in ${isBs(options) ? "BS" : "AD"}
    for (text in value.split(" to ")) {
        val date = NepaliDate.${isBs(options) ? "parse(text.take(10))" : "from(LocalDate.parse(text.take(10)))"}
        println("BS $date AD \${date.toLocalDate()}")
        println("\${date.format("%d %B %Y")} \${date.fiscalYear} \${date.fiscalQuarter}")
    }
}`,
    },
  ];
}

function csharp(options, { value }) {
  const data = options.calendarData;
  return [
    { file: "Terminal", code: `${BUILD("csharp")}\ndotnet add reference npdatetime/bindings/csharp/src/Npdatetime.csproj` },
    {
      file: "Dates.cs",
      code: `using Npdatetime;

${data ? `NepaliDate.SetCalendar(${calendarText(options)});\n` : ""}var value = ${quote(value)}; // what the form sent, in ${isBs(options) ? "BS" : "AD"}
foreach (var text in value.Split(" to "))
{
    var date = ${isBs(options) ? "NepaliDate.Parse(text[..10])" : 'NepaliDate.FromDate(DateOnly.ParseExact(text[..10], "yyyy-MM-dd"))'};
    Console.WriteLine($"BS {date} AD {date.ToDate():yyyy-MM-dd}");
    Console.WriteLine($"{date.Format("%d %B %Y")} {date.FiscalYear} {date.FiscalQuarter}");
}`,
    },
  ];
}

function go(options, { value }) {
  const data = options.calendarData;
  const check = (indent) => `${indent}if err != nil {\n${indent}\tlog.Fatal(err)\n${indent}}\n`;
  return [
    {
      file: "Terminal",
      code: `${BUILD("go")}
go mod edit -replace github.com/4mritGiri/npdatetime/bindings/go=./npdatetime/bindings/go
go get github.com/4mritGiri/npdatetime/bindings/go
export CGO_LDFLAGS="-L$PWD/npdatetime/bindings/c/target/release"
export LD_LIBRARY_PATH="$PWD/npdatetime/bindings/c/target/release"`,
    },
    {
      file: "main.go",
      code: `package main

import (
\t"fmt"
\t"log"
\t"strings"
\t"time"

\tnpdatetime "github.com/4mritGiri/npdatetime/bindings/go"
)

func main() {
${data ? `\tif err := npdatetime.SetCalendar(${calendarText(options)}); err != nil {\n\t\tlog.Fatal(err)\n\t}\n` : ""}\tvalue := ${quote(value)} // what the form sent, in ${isBs(options) ? "BS" : "AD"}
\tfor _, text := range strings.Split(value, " to ") {
${isBs(options) ? "\t\tdate, err := npdatetime.Parse(text[:10])\n" : `\t\tday, err := time.Parse(time.DateOnly, text[:10])\n${check("\t\t")}\t\tdate, err := npdatetime.FromTime(day)\n`}${check("\t\t")}\t\tad, _ := date.AD() // a date that was read has no errors
\t\tlong, _ := date.Format("%d %B %Y")
\t\tyear, _ := date.FiscalYear()
\t\tquarter, _ := date.FiscalQuarter()
\t\tfmt.Println("BS", date, "AD", ad.Format(time.DateOnly))
\t\tfmt.Println(long, year, quarter)
\t}
}`,
    },
  ];
}

function dart(options, { value }) {
  const data = options.calendarData;
  return [
    { file: "Terminal", code: `${BUILD("dart")}\ndart pub add npdatetime --path npdatetime/bindings/dart` },
    {
      file: "bin/dates.dart",
      code: `import 'package:npdatetime/npdatetime.dart';

void main() {
  npdatetimeLibrary = 'npdatetime/bindings/c/target/release/libnpdatetime_c.so'; // .dylib on a Mac, .dll on Windows
${data ? `  NepaliDate.setCalendar('${JSON.stringify(data)}');\n` : ""}  final value = '${value}'; // what the form sent, in ${isBs(options) ? "BS" : "AD"}
  for (final text in value.split(' to ')) {
    final date = NepaliDate.${isBs(options) ? "parse(text.substring(0, 10))" : "fromDateTime(DateTime.parse(text.substring(0, 10)))"};
    print('BS $date AD \${date.toDateTime()}');
    print('\${date.format('%d %B %Y')} \${date.fiscalYear} \${date.fiscalQuarter}');
  }
}`,
    },
  ];
}

function symfonyService(options) {
  return [
    {
      file: "Terminal",
      code: `# The bundle is not on Packagist. It also needs the npdatetime PHP extension, see bindings/php.
git clone https://github.com/4mritGiri/npdatetime
composer config repositories.npdatetime path ./npdatetime/bindings/symfony
composer require "4mritgiri/npdatetime-bundle:*@dev"`,
    },
    {
      file: "src/Service/SubmittedDate.php",
      code: `<?php

namespace App\\Service;

use Npdatetime\\Bundle\\Service\\NepaliDateService;

final class SubmittedDate
{
    public function __construct(private NepaliDateService $dates)
    {
    }

    /** One date of the submitted value, in ${isBs(options) ? "BS" : "AD"}. */
    public function read(string $text): \\NepaliDate
    {
        [$year, $month, $day] = array_map('intval', explode('-', substr($text, 0, 10)));

        return $this->dates->${isBs(options) ? "create" : "fromGregorian"}($year, $month, $day);
    }
}`,
    },
  ];
}

/* ------------------------------------------------------------------ */
/* For AI assistants                                                   */
/* ------------------------------------------------------------------ */

const RULES = `- Future BS dates can change: Nepal finalizes the calendar of each year only shortly before the year begins, so a month of a later year can become a day longer or shorter. For maturity dates, contracts and anything else in a later BS year, store the AD date too and treat it as the fixed one, and set warnUnconfirmed on the field. In code, is_confirmed (isConfirmed) of a date tells whether its year is final. Tell the user to update npdatetime every year, or to connect their own calendar data (calendarData, NPDT_CALENDAR, set_calendar).
- The original input keeps its name and is what the form submits: always YYYY-MM-DD in the calendar given by "mode" (AD when left out), whatever the screen shows. With includeTime it is "YYYY-MM-DD HH:MM".
- A range or fiscal period submits two inputs when there is an end input, otherwise one input holding "start to end".
- "mode" is the calendar of the submitted value. "calendars" and "displayCalendar" only change what people see, BS first when nothing is given. Do not convert dates in the page.
- An input whose name, id or class has "_bs" or "-bs" in it, such as date_bs, submits BS whatever the "mode" option says. The attribute data-mode="AD" on the input wins over both.
- Dates in options may be in either calendar. Write "BS:2083-01-01" or "AD:2026-04-14" to be exact.
- Weekdays are numbers, 0 = Sunday to 6 = Saturday.
- Text that is refused is submitted with "? " before it, so check the value again on the server. NepaliDateField in Django does this; elsewhere write the check.
- Do not add Intl, moment or hand-written BS month tables: convert with npdatetime on the server.
- Load picker.js as a module. It finds inputs with data-npdate by itself, also ones added later. An input made with new NepaliDatePicker() must not have data-npdate too.
- The picker wraps the input in a new element. In React, Vue, Angular and Svelte give the input a parent element of its own, and call destroy() when the component unmounts.
- Set an option only when it differs from its default.`;

function prompt(options) {
  const django = pythonDict(
    only(options, (key) => !DJANGO_SETTINGS.includes(key)),
    "",
  );

  const settings = djangoSettings(options, { everything: false });
  return [
    {
      file: "prompt.md",
      code: `Add a Nepali (Bikram Sambat) date field to this project with the npdatetime picker.

First look at how the project builds forms and loads scripts, and follow that:
- Django: pip install django-npdt, add "npdt" to INSTALLED_APPS, use ${djangoField(options)} from npdt.forms, and put {{ form.media }} in the template.
- React, Vue, Angular, Svelte or another bundler: npm install ${PACKAGE}, import NepaliDatePicker from "${PACKAGE}" and "${PACKAGE}/picker.css".
- Anything else, such as PHP, Laravel, Spring, ASP.NET or Flask: load picker.css and picker.js (type="module") from ${cdn("")}/ and write <input name="date" data-npdate data-npdate-config='OPTIONS AS JSON'>.

Options for JavaScript and data-npdate-config:
\`\`\`json
${literal(options, "json")}
\`\`\`

The same options in Django. mode, language and timezone_name can be arguments of the field; the rest goes in widget_kwargs. Leave out include_time, which the field sets:
\`\`\`python
${django}${settings ? `\n\n# settings.py\n${settings}` : ""}
\`\`\`

Rules:
${RULES}

Use only these options. Every other option is in node_modules/${PACKAGE}/llms.txt. When done, choose a date and check the value the server receives.`,
    },
  ];
}

const KINDS = {
  text: "text",
  color: 'colour, "#1f5671"',
  date: 'date, "BS:2083-01-01"',
  dates: 'list of dates, ["2083-09-20"]',
  numbers: "list of numbers, [30, 90]",
  days: "list of weekdays, [0, 6]",
  check: "true or false",
  periods: '[{"from": date, "to": date, "message": text}], from or to may be left out',
  names: '{"2083-09-27": "Maghe Sankranti"}',
  json: '{"2083": [12 month lengths]}',
};

/** picker.d.ts, the TypeScript types of the npm package. Written by build-llms.mjs. */
export function types() {
  const KIND = {
    text: "string",
    color: "string",
    date: "string",
    dates: "string[]",
    numbers: "number[]",
    days: "number[]",
    check: "boolean",
    periods: "{ from?: string; to?: string; message?: string }[]",
    names: "Record<string, string>",
    json: "Record<string, number[]> | { year: number; months: number[] }[] | string",
  };

  const row = ({ key, label, type, choices, help, default: usual }) => {
    const values = choices ? choices.map(([x]) => JSON.stringify(x)).join(" | ") : KIND[type] + (usual === null ? " | null" : "");
    const text = `${label}${help ? `. ${help}` : ""}`;
    return `/** ${text}. Default: ${JSON.stringify(usual)} */\n  ${key.split(".").pop()}?: ${values};`;
  };

  const theme = SETTINGS.filter((x) => x.key.startsWith("themeOptions."));
  const rest = SETTINGS.filter((x) => !x.key.includes("."));
  return `// Written by scripts/build-llms.mjs from the list of options: npm run llms

/** A chosen day. Year, month and day are BS, whatever the field shows. */
export interface PickedDate {
  year: number;
  month: number;
  day: number;
  /** The AD date as [year, month, day]. */
  toGregorian(): [number, number, number];
  /** "%d %B %Y" in English. */
  format(pattern?: string): string;
  /** The same in Nepali. */
  formatUnicode(pattern?: string): string;
  /** BS, as YYYY-MM-DD. */
  toString(): string;
}

export interface ThemeOptions {
  ${theme.map(row).join("\n  ")}
}

/** Everything is optional. Dates may be written as "BS:2083-01-01" or "AD:2026-04-14". */
export interface NepaliDatePickerOptions {
  ${rest.map(row).join("\n  ")}
  themeOptions?: ThemeOptions;
  /** The second input of a range or period, or its selector. */
  endInput?: HTMLInputElement | string | null;
  /** A date object, {start, end} for a range or period, or null. The text for the server is in picker.input.value. */
  onChange?: ((value: PickedDate | { start: PickedDate; end: PickedDate } | null, picker: NepaliDatePicker) => void) | null;
  onOpen?: ((picker: NepaliDatePicker) => void) | null;
  onClose?: ((picker: NepaliDatePicker) => void) | null;
}

export class NepaliDatePicker {
  constructor(element: HTMLInputElement | string, options?: NepaliDatePickerOptions);
  /** The input of the page. Its value is what the form sends. */
  readonly input: HTMLInputElement;
  readonly endInput?: HTMLInputElement | null;
  readonly isOpen: boolean;
  /** What onChange receives. */
  readonly selected: PickedDate | { start: PickedDate; end: PickedDate } | null;
  open(): void;
  close(returnFocus?: boolean): void;
  toggle(): void;
  /** YYYY-MM-DD in the calendar of mode, or "" for none. onChange is not called. */
  setValue(text: string | null): void;
  selectToday(): void;
  clear(): void;
  /** Remove the picker and put the input back as it was. */
  destroy(): void;

  /** The picker of an input. */
  static readonly instances: Map<HTMLInputElement, NepaliDatePicker>;
  /** Give every input that matches a picker, now and when the page adds more. */
  static init(selector?: string, options?: NepaliDatePickerOptions): void;
  /** Give the browser's own date inputs this picker. */
  static replaceDateInputs(options?: NepaliDatePickerOptions, selector?: string): void;
  /** The last BS year whose calendar is final. */
  static readonly confirmedYear: number;
  static destroyWithin(container: Element | null): void;
  /** Correct the BS calendar of every picker: the address of a JSON document, or its content. Null is the built-in one. */
  static useCalendar(source: string | object | null): Promise<unknown>;
}

export default NepaliDatePicker;
`;
}

/** llms.txt, written by build-llms.mjs. */
export function guide() {
  const rows = SETTINGS.map(({ key, label, type, choices, default: usual }) => {
    const [name, part] = key.split(".");

    const inDjango = part
      ? `settings.NPDT_THEME["${snake(part)}"]`
      : name === "calendarData"
        ? "settings.NPDT_CALENDAR"
        : name === "todayAD"
          ? "set by the server"
          : DJANGO_RAW.includes(name)
            ? name
            : snake(name);

    const kinds = choices
      ? choices
          .filter(([x]) => x !== null)
          .map(([x, text]) => `${JSON.stringify(x)} (${text})`)
          .join(", ")
      : key === "todayAD"
        ? 'AD date, "2026-12-31"'
        : KINDS[type];

    return `| ${key} | ${inDjango} | ${kinds} | ${JSON.stringify(usual)} | ${label} |`;
  });

  const example = (title, id, values) =>
    `### ${title}\n\n${snippet(id, values)
      .filter((x) => x.file !== "Terminal")
      .map(({ file, code }) => `${file}:\n\n\`\`\`${file.split(".").pop()}\n${code}\n\`\`\``)
      .join("\n\n")}`;

  return `# npdatetime

> Nepali (Bikram Sambat, BS) and Gregorian (AD) dates: a date picker for any web page, Django form fields, and conversion libraries for Python, Rust, JavaScript (WASM), Java, Kotlin, C#, Go, Dart, C and PHP.

Written from the picker's own list of options. Supported years: BS 1975 to 2100, and later years are expected, not final. The npm package has TypeScript types.

## Packages

- Any web page, React, Vue, Angular, Svelte: \`npm install ${PACKAGE}\`, or ${cdn("")}/picker.js and picker.css
- Django: \`pip install django-npdt\`, app name \`npdt\`
- Conversion only: \`pip install npdatetime\`, \`cargo add npdatetime\`. These are built from the repository and are not on a package server: Java and Kotlin (bindings/java), C# (bindings/csharp), Go (bindings/go), Dart (bindings/dart), C (bindings/c), the PHP extension (bindings/php) and the Symfony bundle (bindings/symfony)

## Rules

${RULES}

## Options

In Django, mode and language are arguments of the field and the others go in widget_kwargs. Names with settings. are for the whole project. closed_periods is a list of tuples there, (from, to, message), with None for no limit. Options in themeOptions are one object in JavaScript: {themeOptions: {corners: "round"}}.

| JavaScript | Django | Values | Default | Meaning |
|---|---|---|---|---|
${rows.join("\n")}

JavaScript only: endInput (element or selector of the second input of a range), onChange(value, picker), onOpen(picker), onClose(picker).

Django fields, in npdt.forms: NepaliDateField for one date, NepaliDateTimeField with a time, NepaliDateRangeField for kind "range" or "period". Do not pass include_time to them.

## Methods and events

picker.open(), close(), selectToday(), clear(), setValue("YYYY-MM-DD" in the calendar of mode), destroy(). NepaliDatePicker.instances.get(input) gives the picker of an input. The input sends input and change as usual, npd:ready, and npd:disabled-date with detail.date and detail.reason.

## Examples

${example("HTML: a BS date in Nepali, no future dates", "html", { mode: "BS", language: "np", disableFutureDates: true })}

${example("HTML: a date range", "html", { kind: "range" })}

${example("React", "react", { mode: "BS" })}

${example("Vue", "vue", { mode: "BS" })}

${example("Angular", "angular", { mode: "BS" })}

${example("Svelte", "svelte", { mode: "BS" })}

${example("Django: a date", "django", { mode: "BS", disablePastDates: true })}

${example("Django: a fiscal period", "django", { kind: "period", mode: "BS" })}

${example("PHP", "php", { mode: "BS" })}

${example("Laravel", "laravel", { mode: "BS" })}

${example("Spring, with Thymeleaf", "spring", { mode: "BS" })}

${example("ASP.NET, with Razor Pages", "aspnet", { mode: "BS" })}

${example("Python: read a submitted BS value", "python", { mode: "BS" })}

${example("Rust: read a submitted BS value", "rust", { mode: "BS" })}

${example("Java: read a submitted BS value", "java", { mode: "BS" })}

${example("C#: read a submitted BS value", "csharp", { mode: "BS" })}

${example("Go: read a submitted BS value", "go", { mode: "BS" })}
`;
}

/** Parts of the documentation pages, by file name. Written by build-llms.mjs. */
export function docParts() {
  const colours = { js: "javascript", ts: "typescript", cs: "csharp", cshtml: "html", svelte: "html" };

  const files = (id, values) =>
    snippet(id, values)
      .filter((x) => x.file !== "Terminal")
      .map(({ file, code }) => {
        const end = file.split(".").pop();
        return `\`${file}\`\n\n\`\`\`${file.endsWith(".blade.php") ? "html" : colours[end] || end}\n${code}\n\`\`\``;
      })
      .join("\n\n");

  const values = { mode: "BS", disableFutureDates: true };
  const servers = { flask: "Flask", laravel: "Laravel", spring: "Spring with Thymeleaf", aspnet: "ASP.NET with Razor Pages" };
  return {
    "angular.md": `${files("angular", values)}\n`,
    "svelte.md": `${files("svelte", values)}\n`,
    "servers.md": `${Object.entries(servers)
      .map(([id, title]) => `### ${title}\n\n${files(id, values)}`)
      .join("\n\n")}\n`,
  };
}

/** The table of options for the documentation site, by group. Written by build-llms.mjs. */
export function optionTables() {
  const cell = (text) => text.replace(/\|/g, "\\|");
  return GROUPS.map(({ title, settings }) => {
    const rows = settings.map(({ key, label, type, choices, default: usual, help }) => {
      const name = key.split(".");

      const django = name[1]
        ? `NPDT_THEME["${snake(name[1])}"]`
        : ({ calendarData: "NPDT_CALENDAR", todayAD: "" }[key] ?? (DJANGO_RAW.includes(key) ? key : snake(key)));

      const values = choices
        ? choices
            .filter(([x]) => x !== null)
            .map(([x, text]) => `\`${JSON.stringify(x)}\` ${text}`)
            .join("<br>")
        : key === "todayAD"
          ? 'AD date, \`"2026-12-31"\`'
          : KINDS[type];

      return `| \`${key}\` | ${django && `\`${django}\``} | ${cell(values)} | \`${JSON.stringify(usual)}\` | ${label}${help ? `. ${help}` : ""} |`;
    });

    return `## ${title}\n\n| JavaScript | Django | Values | Default | What it does |\n|---|---|---|---|---|\n${rows.join("\n")}\n`;
  }).join("\n");
}

export const SNIPPETS = [
  { id: "html", group: "Show the picker", label: "HTML", write: html },
  { id: "js", group: "Show the picker", label: "JavaScript", write: javascript },
  { id: "react", group: "Show the picker", label: "React", write: react },
  { id: "vue", group: "Show the picker", label: "Vue", write: vue },
  { id: "angular", group: "Show the picker", label: "Angular", write: angular },
  { id: "svelte", group: "Show the picker", label: "Svelte", write: svelte },
  { id: "django", group: "Show the picker", label: "Django form", write: django },
  { id: "django-project", group: "Show the picker", label: "Django project", write: djangoProject },
  { id: "flask", group: "Show the picker", label: "Flask", write: flask },
  { id: "laravel", group: "Show the picker", label: "Laravel", write: laravel },
  { id: "symfony", group: "Show the picker", label: "Symfony", write: symfony },
  { id: "php", group: "Show the picker", label: "PHP", write: php },
  { id: "spring", group: "Show the picker", label: "Spring", write: spring },
  { id: "aspnet", group: "Show the picker", label: "ASP.NET", write: aspnet },
  { id: "json", group: "Show the picker", label: "JSON", write: (o) => [{ file: "options.json", code: literal(o, "json") }] },
  { id: "ai", group: "Show the picker", label: "AI prompt", write: prompt },
  { id: "python", group: "Read the value", label: "Python", write: python },
  { id: "rust", group: "Read the value", label: "Rust", write: rust },
  { id: "wasm", group: "Read the value", label: "JavaScript", write: wasm },
  { id: "java", group: "Read the value", label: "Java", write: java },
  { id: "kotlin", group: "Read the value", label: "Kotlin", write: kotlin },
  { id: "csharp", group: "Read the value", label: "C#", write: csharp },
  { id: "go", group: "Read the value", label: "Go", write: go },
  { id: "dart", group: "Read the value", label: "Dart", write: dart },
  { id: "php-read", group: "Read the value", label: "PHP", write: phpLibrary },
  { id: "symfony-read", group: "Read the value", label: "Symfony", write: symfonyService },
];

/** [{file, code}] for one language, from the settings that were changed. */
export function snippet(id, values, { version = "", value = "" } = {}) {
  const options = pickerOptions(values);
  const sample = value || (isBs(options) ? "2083-09-16" : "2026-12-31");
  return SNIPPETS.find((x) => x.id === id).write(options, { version, value: sample });
}
