/** The playground page: settings on the left, the real picker and its code on the right. */
import NepaliDatePicker, { CALENDARS, FIRST, LAST, createText, fiscalQuarter, fiscalYear, iso, toSerial } from "../picker.js";
import { GROUPS, SETTINGS, SNIPPETS, TYPES, changed, pickerOptions, snippet } from "./playground-code.js";

const $ = (id) => document.getElementById(id);
const other = (c) => (c === "BS" ? "AD" : "BS");

/** An element with properties and children. Text is always text, never HTML. */
function el(tag, properties = {}, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(properties)) {
    if (key in node) node[key] = value;
    else node.setAttribute(key, value);
  }
  node.append(...children);
  return node;
}

/* ------------------------------------------------------------------ */
/* Settings                                                            */
/* ------------------------------------------------------------------ */

let values = {}; // only what differs from the defaults
const controls = new Map(); // key: {box, wrong, write}
const DAYS = ["S", "M", "T", "W", "T", "F", "S"];
const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

function change(key, value) {
  values = changed({ ...values, [key]: value });
  update();
}

function control(setting) {
  const { key, label, type, default: usual } = setting;
  const id = `set-${key}`;
  const wrong = el("div", { className: "wrong", id: `${id}-wrong` });
  const box = el("div", { className: `set ${type}` });
  let write;

  if (type === "check") {
    const input = el("input", { type: "checkbox", id, onchange: () => change(key, input.checked) });
    box.append(el("label", {}, input, label));
    write = (value) => (input.checked = value);
  } else if (type === "select") {
    const input = el("select", { id, onchange: () => change(key, setting.choices[input.selectedIndex][0]) });
    input.append(...setting.choices.map(([, text]) => el("option", {}, text)));
    box.append(el("label", { htmlFor: id }, label), input);
    write = (value) => (input.selectedIndex = setting.choices.findIndex(([x]) => x === value));
  } else if (type === "days") {
    const read = () => inputs.flatMap((input, day) => (input.checked ? [day] : []));
    const inputs = DAYS.map((_, day) => el("input", { type: "checkbox", ariaLabel: DAY_NAMES[day], onchange: () => change(key, read()) }));
    const row = el("div", { className: "days", role: "group", ariaLabel: label });
    row.append(...inputs.map((input, day) => el("label", { title: DAY_NAMES[day] }, input, DAYS[day])));
    box.append(el("span", { className: "name" }, label), row);
    write = (value) => inputs.forEach((input, day) => (input.checked = value.includes(day)));
  } else if (type === "color") {
    const input = el("input", { type: "color", id, oninput: () => change(key, input.value) });
    const usualButton = el("button", { type: "button", className: "btn", onclick: () => change(key, usual) }, "Default");
    box.append(el("label", { htmlFor: id }, label), el("div", { className: "colour" }, input, usualButton));
    write = (value) => (input.value = value || setting.shown);
  } else {
    const long = Boolean(setting.rows);
    const input = el(long ? "textarea" : "input", { id, placeholder: setting.placeholder || "", spellcheck: false });
    if (long) input.rows = setting.rows;
    input.setAttribute("aria-describedby", wrong.id);
    input.addEventListener("input", () => {
      const text = input.value.trim();
      let value = usual;
      try {
        if (text) value = TYPES[type].read(text);
        wrong.textContent = "";
      } catch (error) {
        wrong.textContent = error.message;
      }
      input.setAttribute("aria-invalid", Boolean(wrong.textContent));
      if (!wrong.textContent) change(key, value);
    });
    box.append(el("label", { htmlFor: id }, label), input);
    if (setting.suggestions) {
      input.setAttribute("list", `${id}-list`);
      box.append(el("datalist", { id: `${id}-list` }, ...setting.suggestions.map((value) => el("option", { value }))));
    }
    write = (value) => {
      input.value = value === null ? "" : TYPES[type].write(value);
      wrong.textContent = "";
      input.removeAttribute("aria-invalid");
    };
  }
  if (setting.help) box.append(el("div", { className: "help" }, setting.help));
  box.append(wrong);
  controls.set(key, { box, wrong, write });
  return box;
}

const counts = GROUPS.map((group, i) => {
  const count = el("span", { className: "count" });
  const rows = el("div", { className: "rows" }, ...group.settings.map(control));
  $("groups").append(el("details", { open: i < 2 }, el("summary", {}, `${group.title} `, count), rows));
  return count;
});

/** Put the values into the controls, after a reset or a ready-made field. */
function load(next) {
  values = changed(next);
  for (const { key, default: usual } of SETTINGS) controls.get(key).write(Object.hasOwn(values, key) ? values[key] : usual);
  update();
}

/* ------------------------------------------------------------------ */
/* The field                                                           */
/* ------------------------------------------------------------------ */

let picker = null;
let days = null; // the chosen days, kept when a setting changes: [start] or [start, end]
let time = null;
const states = {};

function log(name, detail = "") {
  const box = $("log");
  box.textContent += `${name}${detail ? `  ${detail}` : ""}\n`;
  if (box.textContent.length > 8000) box.textContent = box.textContent.slice(-6000);
  box.scrollTop = box.scrollHeight;
}
const submitted = () => picker.sources.map((source) => source.value);

function buildField() {
  const options = pickerOptions(values, { forCode: false });
  delete options.calendarData; // set for the page, in useCalendarData
  const host = $("preview");
  NepaliDatePicker.destroyWithin(host);

  const range = Boolean(options.kind);
  const name = range ? "start_date" : "date";
  const input = el("input", { id: "preview-input", name });
  const end = range ? el("input", { name: "end_date", ariaLabel: "End date" }) : null;
  const label = el("label", { className: "label", htmlFor: input.id }, range ? "Period" : "Date");
  const parts = [label, input, ...(end ? [end] : [])];

  let base = null;
  if (options.baseField) {
    base = el("input", { id: "preview-base", name: options.baseField });
    parts.unshift(el("div", { className: "base" }, el("label", { className: "label", htmlFor: base.id }, options.baseField), base));
  }
  host.replaceChildren(...parts);
  if (base) {
    const { language, theme, themeOptions, density, todayAD } = options;
    new NepaliDatePicker(base, { language, theme, themeOptions, density, todayAD }).selectToday();
  }

  const calendar = options.mode || "AD";
  if (days) {
    const texts = days.map((day) => iso(day, calendar));
    input.value = options.includeTime && time ? `${texts[0]} ${time}` : texts[0];
    if (end) end.value = texts[1] || texts[0];
  }
  Object.assign(input, states);
  if (end) Object.assign(end, states);

  picker = new NepaliDatePicker(input, {
    ...options,
    endInput: end,
    onChange: () => {
      remember();
      log("onChange", submitted().join(" to ") || "null");
    },
    onOpen: () => log("onOpen"),
    onClose: () => log("onClose"),
  });
  drawFacts();
}

function remember() {
  const value = picker.value;
  days = value === null ? null : Array.isArray(value) ? value.filter((day) => day !== null) : [value];
  time = picker.time || null;
  drawFacts();
  drawCode();
}

function facts(list, rows) {
  list.replaceChildren(...rows.flatMap(([name, value, className = ""]) => [el("dt", {}, name), el("dd", { className }, value)]));
}

function drawFacts() {
  const inCalendar = (c) => (!picker.error && days?.map((day) => iso(day, c)).join(" to ")) || "–";
  facts($("facts"), [
    ["Submitted", submitted().filter(Boolean).join(" to ") || "empty", "mono"],
    ["In BS", inCalendar("BS"), "mono"],
    ["In AD", inCalendar("AD"), "mono"],
    ["Message", picker.echo.textContent || "–"],
  ]);
}

$("preview").addEventListener("change", (e) => {
  if (!picker?.sources.includes(e.target)) return;
  log("change", e.target.value || "empty");
  setTimeout(drawFacts); // the message under the field is written after this event
});
$("preview").addEventListener("npd:disabled-date", (e) => log("npd:disabled-date", `${e.detail.date}: ${e.detail.reason}`));

$("width").addEventListener("input", (e) => ($("preview").style.width = `${e.target.value}px`));
$("preview").style.width = `${$("width").value}px`;

document.querySelectorAll("[data-state]").forEach((box) => {
  box.checked = false;
  box.addEventListener("change", () => {
    states[box.dataset.state] = box.checked;
    picker.sources.forEach((source) => (source[box.dataset.state] = box.checked));
  });
});
document.querySelectorAll("[data-call]").forEach((button) =>
  button.addEventListener("click", () => {
    const call = button.dataset.call;
    if (call === "setValue") {
      const [start, end] = $("set-value").value.trim().split(/\s+to\s+/);
      if (picker.endInput) picker.endInput.value = end || start;
      picker.setValue(start);
      remember();
    } else picker[call]();
    log(`${call}()`);
  }),
);

/* ------------------------------------------------------------------ */
/* Code                                                                */
/* ------------------------------------------------------------------ */

let language = "html";
let version = "";

async function copy(text, button) {
  const words = button.textContent;
  let done = true;
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    // no permission, or a page that is not on localhost or https
    const area = el("textarea", { value: text });
    document.body.append(area);
    area.select();
    done = document.execCommand("copy");
    area.remove();
  }
  button.textContent = done ? "Copied" : "Press Ctrl+C";
  setTimeout(() => (button.textContent = words), 1500);
}
const copyButton = (text) => {
  const button = el("button", { type: "button", className: "btn" }, "Copy");
  button.addEventListener("click", () => copy(text, button));
  return button;
};

for (const group of new Set(SNIPPETS.map((x) => x.group))) {
  const row = el("div", { className: "group", role: "group", ariaLabel: group });
  for (const { id, label } of SNIPPETS.filter((x) => x.group === group)) {
    const button = el("button", { type: "button", className: "btn" }, label);
    button.dataset.language = id;
    button.addEventListener("click", () => {
      language = id;
      drawCode();
    });
    row.append(button);
  }
  $("tabs").append(el("div", {}, el("span", { className: "name" }, group), row));
}

function drawCode() {
  document.querySelectorAll("[data-language]").forEach((b) => b.setAttribute("aria-pressed", b.dataset.language === language));
  const calendar = values.mode || "AD";
  const value = days?.map((day) => iso(day, calendar)).join(" to ") || "";
  $("files").replaceChildren(
    ...snippet(language, values, { version, value }).map(({ file, code }) =>
      el("div", { className: "file" }, el("header", {}, el("span", { className: "mono" }, file), copyButton(code)), el("pre", { tabIndex: 0 }, code)),
    ),
  );
}

fetch("../package.json")
  .then((response) => response.json())
  .then((data) => {
    version = data.version;
    drawCode();
  })
  .catch(() => {}); // the address without a version is the latest release

/* ------------------------------------------------------------------ */
/* Ready-made fields                                                   */
/* ------------------------------------------------------------------ */

function readyMade() {
  const { y, m } = CALENDARS.BS.parts(picker.today);
  const lastMonth = iso(CALENDARS.BS.serial(y, m, 1) - 1, "BS");
  return [
    ["Value date", "Dates before this month are closed, and so are future dates.", {
      closedPeriods: [{ to: `BS:${lastMonth}`, message: "Books are closed for this period" }],
      disableFutureDates: true,
    }],
    ["Maturity date", "Buttons add days to the value date. A holiday or weekly off gives a warning and the next working day.", {
      tenorDays: [30, 90, 180, 365], baseField: "value_date", warnNonWorking: true,
    }],
    ["Date of birth", "Shows the age, so a wrong decade is obvious.", { knownDate: true, disableFutureDates: true }],
    ["Report period", "A range with shortcuts for months, quarters and fiscal years.", { kind: "range", disableFutureDates: true }],
    ["VAT period", "A fiscal month, a quarter or the whole year in one click.", { kind: "period" }],
    ["Registration date", "BS only, in Nepali. The server receives a BS date.", { mode: "BS", calendars: "bs", language: "np" }],
    ["Passport expiry", "AD only, for passports, SWIFT and foreign currency.", { calendars: "ad", disablePastDates: true }],
    ["Appointment", "Working days from today, with a time.", { includeTime: true, disablePastDates: true, disableWeekends: true }],
    ["Both calendars", "BS and AD together, in the input and in every day box.", { inputShows: "both", dayBoxShows: "both", showCalendarSwitch: true }],
    ["Nothing under the field", "Without the weekday and fiscal quarter the field takes no space below it.", { showFiscalQuarter: false }],
  ];
}

function drawCards() {
  $("cards").replaceChildren(
    ...readyMade().map(([title, text, settings], i) => {
      const input = el("input", { id: `ready-${i}`, name: `ready_${i}` });
      const button = el("button", { type: "button", className: "btn" }, "Use these settings");
      button.addEventListener("click", () => {
        days = null;
        time = null;
        load(settings);
        $("field").scrollIntoView();
      });
      const card = el("div", { className: "panel" }, el("label", { className: "label", htmlFor: input.id }, title), input, el("p", {}, text), button);
      card.picker = () => new NepaliDatePicker(input, { ...pickerOptions(settings), baseField: null });
      return card;
    }),
  );
  for (const card of $("cards").children) card.picker();
}

/* ------------------------------------------------------------------ */
/* Typing                                                              */
/* ------------------------------------------------------------------ */

const EXAMPLES = [
  "Jan 1 2027", "17 poush 2083", "१७ पुस २०८३", "१ जनवरी २०२७", "2083/09/17", "17/09/2083", "20830917", "2027-01-01",
  "वि.सं. २०८३ पुस १७", "today", "भोलि", "+90", "+3m", "+1y", "17", "2083-08-30", "32 jan 2027", "hello",
];

let typedCalendar = "BS"; // the choice made here, kept while the field shows one calendar only

function read(raw) {
  const c = picker.only || typedCalendar;
  const text = createText({ ...picker.options, today: picker.today });
  return { c, text, result: text.parse(raw, c, { known: picker.options.knownDate, only: picker.only }) };
}

function drawTyped() {
  $("typed-calendar").disabled = Boolean(picker.only);
  $("typed-calendar").value = picker.only || typedCalendar;
  const { c, text, result } = read($("typed").value);
  const show = (x) => `${text.long(x.s, x.c || c)} ${x.c || c}`;
  if (result.err) {
    facts($("typed-result"), [["Refused", result.err, "bad"], ...(result.alt ? [["Offered instead", show(result.alt)]] : [])]);
  } else if (result.s === undefined) facts($("typed-result"), [["Result", "empty"]]);
  else {
    const refused = picker.only && (result.c || c) !== picker.only;
    facts($("typed-result"), [
      refused ? ["Refused", `This field takes ${picker.only} dates only`, "bad"] : ["Shown as", text.show(result.s, c)],
      ["BS", `${iso(result.s, "BS")}, ${text.long(result.s, "BS")}`],
      ["AD", `${iso(result.s, "AD")}, ${text.long(result.s, "AD")}`],
      ...(result.maybe ? [["Could also be", show(result.maybe)]] : []),
      ...(result.swap ? [["With day and month exchanged", show(result.swap)]] : []),
    ]);
  }
  $("examples").replaceChildren(
    ...EXAMPLES.map((raw) => {
      const { result: r } = read(raw);
      const button = el("button", { type: "button", className: "link" }, raw);
      button.addEventListener("click", () => {
        $("typed").value = raw;
        drawTyped();
        $("typed").focus();
      });
      const cells = r.err ? [el("td", { colSpan: 2, className: "bad" }, r.err)] : ["BS", "AD"].map((x) => el("td", {}, iso(r.s, x)));
      return el("tr", {}, el("td", {}, button), ...cells);
    }),
  );
}
$("typed").addEventListener("input", drawTyped);
$("typed-calendar").addEventListener("change", (e) => {
  typedCalendar = e.target.value;
  drawTyped();
});

/* ------------------------------------------------------------------ */
/* Convert                                                             */
/* ------------------------------------------------------------------ */

let wasm = null;
let wasmError = "";
const wasmReady = NepaliDatePicker._loadWasm().then(
  (library) => (wasm = library),
  () => (wasmError = "Not built: run make build-js"),
);

function byPicker(day, pattern) {
  const text = createText({ language: "en", format: pattern, today: day });
  return {
    BS: iso(day, "BS"),
    AD: iso(day, "AD"),
    Formatted: text.show(day, "BS"),
    "In Nepali": createText({ language: "np", today: day }).long(day, "BS"),
    Weekday: DAY_NAMES[(((day + 4) % 7) + 7) % 7],
    "Fiscal year": text.fiscalYearName(fiscalYear(day)),
    "Fiscal quarter": String(fiscalQuarter(day)),
  };
}
const two = (x) => String(x).padStart(2, "0");
const joined = ([y, m, d]) => `${y}-${two(m)}-${two(d)}`;

function byRust(c, start, add, pattern) {
  const [y, m, d] = iso(start, c).split("-").map(Number);
  const first = c === "BS" ? new wasm.NepaliDate(y, m, d) : wasm.NepaliDate.fromGregorian(y, m, d);
  const date = first.addDays(add);
  return {
    BS: date.toString(),
    AD: joined(date.toGregorian()),
    Formatted: date.format(pattern),
    "In Nepali": date.formatUnicode(),
    "Fiscal year": date.fiscalYear,
    "Fiscal quarter": String(date.fiscalQuarter),
    Tithi: date.tithi(),
  };
}

function drawConverted() {
  const c = $("from-calendar").value;
  const problem = (text) => $("converted").replaceChildren(el("tr", {}, el("td", { colSpan: 3, className: "bad" }, text)));
  const start = toSerial(`${c}:${$("from").value.trim()}`, c);
  if (start === null) return problem(`There is no such ${c} date, or it is outside the supported years.`);
  const add = Math.trunc(Number($("add").value)) || 0;
  const day = start + add;
  if (day < FIRST || day > LAST) return problem("That is outside the supported years.");
  const left = byPicker(day, $("pattern").value);
  let right = {};
  let error = wasmError || (wasm ? "" : "Loading");
  if (wasm) {
    try {
      right = byRust(c, start, add, $("pattern").value);
    } catch (e) {
      error = String(e.message || e);
    }
  }
  $("converted").replaceChildren(
    ...[...new Set([...Object.keys(left), ...Object.keys(right)])].map((name, i) => {
      const differs = (name === "BS" || name === "AD") && right[name] && right[name] !== left[name];
      return el("tr", {}, el("th", {}, name), el("td", {}, left[name] ?? "–"), el("td", { className: differs ? "bad" : "" }, right[name] ?? (i ? "–" : error || "–")));
    }),
  );
}
for (const id of ["from", "from-calendar", "add", "pattern"]) $(id).addEventListener("input", drawConverted);

$("check-all").addEventListener("click", async () => {
  const result = $("check-result");
  const say = (text, className) => Object.assign(result, { textContent: text, className });
  say("Checking", "");
  await wasmReady;
  if (!wasm) return say(wasmError, "bad");
  await new Promise((done) => setTimeout(done)); // let the word appear
  try {
    for (let day = FIRST; day <= LAST; day++) {
      const { y, m, d } = CALENDARS.BS.parts(day);
      const date = new wasm.NepaliDate(y, m, d);
      const ad = joined(date.toGregorian());
      date.free();
      if (ad !== iso(day, "AD")) return say(`They differ on BS ${iso(day, "BS")}: picker ${iso(day, "AD")}, Rust ${ad}`, "bad");
    }
  } catch (error) {
    return say(String(error.message || error), "bad");
  }
  say(`${(LAST - FIRST + 1).toLocaleString("en")} days agree`, "good");
});

/* ------------------------------------------------------------------ */
/* Putting it together                                                 */
/* ------------------------------------------------------------------ */

let calendarText = "null";
/** Corrected month lengths are for the whole page, so they do not go to one picker. */
function useCalendarData() {
  const data = values.calendarData ?? null;
  const text = JSON.stringify(data);
  if (text === calendarText) return;
  calendarText = text;
  NepaliDatePicker.useCalendar(data).then(
    () => "",
    (error) => error.message,
  ).then((message) => {
    if (text !== calendarText) return; // changed again meanwhile
    controls.get("calendarData").wrong.textContent = message;
    drawAll();
  });
}

function drawAll() {
  buildField();
  drawCode();
  drawTyped();
  drawConverted();
}

function update() {
  useCalendarData();
  for (const { key } of SETTINGS) controls.get(key).box.classList.toggle("changed", Object.hasOwn(values, key));
  GROUPS.forEach((group, i) => {
    const count = group.settings.filter(({ key }) => Object.hasOwn(values, key)).length;
    counts[i].textContent = count ? `${count} changed` : "";
  });
  const text = Object.keys(values).length ? `?s=${encodeURIComponent(JSON.stringify(values))}` : location.pathname;
  history.replaceState(null, "", text + location.hash);
  drawAll();
}

$("settings").addEventListener("submit", (e) => e.preventDefault());
$("reset").addEventListener("click", () => load({}));
$("share").addEventListener("click", (e) => copy(location.href, e.currentTarget));
// not on the website, which has its own switch
$("page-theme")?.addEventListener("click", (e) => {
  const page = document.documentElement.dataset;
  page.theme = page.theme === "dark" ? "light" : "dark";
  e.currentTarget.textContent = page.theme === "dark" ? "Light page" : "Dark page";
});

let shared = {};
try {
  shared = JSON.parse(new URLSearchParams(location.search).get("s")) || {};
} catch {
  // not a link made here
}
$("server").remove();
$("app").hidden = false;
load(shared);
drawCards();
wasmReady.then(drawConverted);
