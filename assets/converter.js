/** The converter page. */

import NepaliDatePicker, { CALENDARS, fiscalQuarter, fiscalYear, iso, toSerial } from "../picker.js";
import { WEEKDAYS, chosenDay, drawMonth, el, english, keepDay, nepali, weekday } from "./calendar.js";
import { copyText } from "./code.js";
import { sun, tithi } from "./panchang.js";

const $ = (id) => document.getElementById(id);

const picker = new NepaliDatePicker($("np-date"), { mode: "AD", displayCalendar: "BS", showFiscalQuarter: false, warnUnconfirmed: true, onChange: changed });
const asked = new URLSearchParams(location.search).get("date");
let day = (asked ? toSerial(asked, "BS") : null) ?? chosenDay();

function choose(next) {
  picker.setValue(iso(next, "AD"));
  changed();
}

function changed() {
  if (picker.value !== null) day = picker.value;
  draw();
}

function draw() {
  drawMonth($("np-month"), day, picker.today, choose);
  keepDay(day);
  $("np-big").textContent = nepali.long(day, "BS").replace(/^(\S+) (\S+), (\S+)$/, "$1 $2");
  const moon = tithi(day);
  const [sunrise, sunset] = sun(day);

  const rows = [
    ["BS", english.long(day, "BS"), iso(day, "BS")],
    ["AD", english.long(day, "AD"), iso(day, "AD")],
    ["नेपाली", nepali.long(day, "BS"), nepali.n(iso(day, "BS"))],
    ["Day", WEEKDAYS[weekday(day)], ""],
    ["Fiscal year", `${english.fiscalYearName(fiscalYear(day)).replace("FY ", "")}, quarter ${fiscalQuarter(day)}`, ""],
    ["Tithi at sunrise", `${moon.name}, ${moon.nameNp}`, ""],
    ["Sun in Kathmandu", `Rises ${sunrise}, sets ${sunset}`, ""],
  ];

  $("np-answers").replaceChildren(
    ...rows.flatMap(([name, value, code]) => [
      el("dt", {}, name),
      el("dd", {}, el("span", name === "नेपाली" ? { lang: "ne" } : {}, value), ...(code ? [copyable(code)] : [])),
    ]),
  );

  const { y, m } = CALENDARS.BS.parts(day);
  let total = 0;

  const months = Array.from({ length: 12 }, (_, i) => {
    const first = CALENDARS.BS.serial(y, i + 1, 1);
    const length = CALENDARS.BS.len(y, i + 1);
    total += length;
    return el(
      "tr",
      { className: i + 1 === m ? "now" : "" },
      el("th", { scope: "row" }, english.long(first, "BS").split(" ")[0]),
      el("td", { lang: "ne" }, nepali.long(first, "BS").split(" ")[0]),
      el("td", {}, String(length)),
      el("td", {}, `${WEEKDAYS[weekday(first)]}, ${english.long(first, "AD")}`),
    );
  });

  $("np-year").replaceChildren(...months);
  $("np-year-title").textContent = `BS ${y}, a year of ${total} days`;
}

/** A value that is copied with one click. */
function copyable(code) {
  const button = el("button", { type: "button", title: "Copy" }, el("code", {}, code));
  button.addEventListener("click", () => copyText(code, button.firstChild));
  return button;
}

const between = new NepaliDatePicker($("np-from"), {
  kind: "range",
  mode: "AD",
  displayCalendar: "BS",
  showFiscalQuarter: false,
  showHint: false,
  onChange: count,
});

function count() {
  const [a, b] = between.value || [];

  if (a === undefined || b === null || b === undefined) {
    $("np-days").textContent = "";
    return;
  }

  const n = b - a;
  const days = (x) => `${x.toLocaleString("en")} ${x === 1 ? "day" : "days"}`;
  $("np-days").textContent = `${days(n)} apart, or ${days(n + 1)} counting both.`;
}

$("np-link").addEventListener("click", (e) => {
  const link = new URL(location.href);
  link.search = `?date=BS:${iso(day, "BS")}`;
  link.hash = "";
  copyText(link.href, e.currentTarget);
});

choose(day);
