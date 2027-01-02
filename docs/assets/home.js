/** The home page: one date, chosen once, used by the calendar sheet and the code. */

import NepaliDatePicker, { CALENDARS, FIRST, LAST, fiscalQuarter, fiscalYear, iso } from "../picker.js";
import { SNIPPETS, pickerOptions, snippet } from "./playground-code.js";
import { WEEKDAYS, chosenDay, drawMonth, el, english, keepDay, nepali, weekday } from "./calendar.js";
import { codeWindow } from "./code.js";
import { sun, tithi } from "./panchang.js";

const $ = (id) => document.getElementById(id);
const two = (x) => String(x).padStart(2, "0");

/* ---- the date ---- */
const input = $("np-date");
const picker = new NepaliDatePicker(input, { mode: "AD", displayCalendar: "BS", showTodayButton: true, onChange: changed });
let day = chosenDay();

function choose(next) {
  picker.setValue(iso(next, "AD"));
  changed();
}

function changed() {
  if (picker.value !== null) day = picker.value;
  drawMonth($("np-month"), day, picker.today, choose);
  keepDay(day);
  drawFacts();
  drawLanguage();
}

function drawFacts() {
  const moon = tithi(day);
  const [sunrise, sunset] = sun(day);
  const year = fiscalYear(day);

  const facts = [
    ["bs", "Bikram Sambat", english.long(day, "BS")],
    ["ad", "Gregorian", english.long(day, "AD")],
    ["nepali", "In Nepali", nepali.long(day, "BS")],
    ["weekday", "Day", WEEKDAYS[weekday(day)]],
    ["fiscal", "Fiscal year", `FY ${year}/${two((year + 1) % 100)}, Q${fiscalQuarter(day)}`],
    ["tithi", "Tithi", moon.name],
    ["sunrise", "Sunrise in Kathmandu", sunrise],
    ["sunset", "Sunset", sunset],
  ];

  $("np-facts").replaceChildren(
    ...facts.map(([id, name, value]) => {
      const dd = el("dd", id === "nepali" ? { lang: "ne" } : {}, value);
      const row = el("div", {}, el("dt", {}, name), dd);
      row.dataset.fact = id;
      return row;
    }),
  );
}

document.querySelectorAll(".np-tries button").forEach((button) =>
  button.addEventListener("click", () => {
    const field = picker.fields[0];
    field.value = button.textContent;
    field.dispatchEvent(new Event("change", { bubbles: true }));
  }),
);

/* ---- the same date in each language ---- */
const LANGUAGES = {
  Python: (x) => `from npdatetime import NepaliDate

date = NepaliDate(${x.bs})
date.to_gregorian()       # (${x.ad})
date.format("%d %B %Y")   # ${x.long}
date.fiscal_year          # ${x.fiscal}
date.fiscal_quarter       # ${x.quarter}

NepaliDate.from_gregorian(${x.ad})   # ${x.iso}`,
  JavaScript: (x) => `import init, { NepaliDate } from "@4mritgiri/npdatetime/pkg/npdatetime_wasm.js";
await init();

const date = new NepaliDate(${x.bs});
date.toGregorian();         // [${x.ad}]
date.format("%d %B %Y");    // ${x.long}
date.fiscalYear;            // ${x.fiscal}
date.fiscalQuarter;         // ${x.quarter}

NepaliDate.fromGregorian(${x.ad});   // ${x.iso}`,
  Rust: (x) => `use npdatetime::prelude::*;

fn main() -> Result<()> {
    let date = NepaliDate::new(${x.bs})?;
    println!("{:?}", date.to_gregorian()?);       // (${x.ad})
    println!("{}", date.format("%d %B %Y"));      // ${x.long}
    println!("{}", date.fiscal_year());           // ${x.fiscal}
    println!("{}", date.fiscal_quarter());        // ${x.quarter}

    println!("{}", NepaliDate::from_gregorian(${x.ad})?);   // ${x.iso}
    Ok(())
}`,
  "Django template": (x) => `{% load nepali_date %}

{{ "${x.iso}"|to_gregorian_date }}              {# ${x.adIso} #}
{{ "${x.adIso}"|to_nepali_date }}                 {# ${x.iso} #}
{{ "${x.iso}"|format_nepali_date:"%d %B %Y" }}  {# ${x.long} #}
{{ "${x.iso}"|fiscal_year }}                    {# ${x.fiscal} #}`,
  Java: (x) => `import java.time.LocalDate;
import npdatetime.NepaliDate;

NepaliDate date = NepaliDate.of(${x.bs});
date.toLocalDate();         // ${x.adIso}
date.format("%d %B %Y");    // ${x.long}
date.getFiscalYear();       // ${x.fiscal}
date.getFiscalQuarter();    // ${x.quarter}

NepaliDate.from(LocalDate.of(${x.ad}));   // ${x.iso}`,
  "C#": (x) => `using Npdatetime;

var date = new NepaliDate(${x.bs});
date.ToDate();              // ${x.adIso}
date.Format("%d %B %Y");    // ${x.long}
date.FiscalYear;            // ${x.fiscal}
date.FiscalQuarter;         // ${x.quarter}

NepaliDate.FromDate(new DateOnly(${x.ad}));   // ${x.iso}`,
  PHP: (x) => `<?php
$date = new NepaliDate(${x.bs});
$date->to_gregorian();        // [${x.ad}]
$date->format('%d %B %Y');    // ${x.long}

echo NepaliDate::from_gregorian(${x.ad});   // ${x.iso}`,
};

// %B in the libraries. The picker says Asoj for the sixth month, and the Django filter Mangshir for the eighth.
const MONTHS = "Baisakh Jestha Ashadh Shrawan Bhadra Ashwin Kartik Mangsir Poush Magh Falgun Chaitra".split(" ");

const FILES = {
  Python: "example.py",
  JavaScript: "example.js",
  Rust: "main.rs",
  "Django template": "template.html",
  Java: "Example.java",
  "C#": "Example.cs",
  PHP: "example.php",
};

let language = "Python";

function drawLanguage() {
  const bs = CALENDARS.BS.parts(day);
  const ad = CALENDARS.AD.parts(day);
  const year = fiscalYear(day);
  const month = language === "Django template" && bs.m === 8 ? "Mangshir" : MONTHS[bs.m - 1];

  const code = LANGUAGES[language]({
    bs: `${bs.y}, ${bs.m}, ${bs.d}`,
    ad: `${ad.y}, ${ad.m}, ${ad.d}`,
    iso: iso(day, "BS"),
    adIso: iso(day, "AD"),
    long: `${two(bs.d)} ${month} ${bs.y}`,
    fiscal: `${year}/${two((year + 1) % 100)}`,
    quarter: fiscalQuarter(day),
  });

  $("np-language").replaceChildren(codeWindow(FILES[language], code));
}

/** A row of buttons of which one is on. */
function choices(box, names, chosen, pick) {
  const buttons = names.map(([value, label]) => {
    const button = el("button", { type: "button" }, ...[label].flat());
    button.setAttribute("aria-pressed", value === chosen);

    button.addEventListener("click", () => {
      buttons.forEach((b) => b.setAttribute("aria-pressed", b === button));
      pick(value);
    });

    return button;
  });

  box.append(...buttons);
}

choices(
  $("np-languages"),
  Object.keys(LANGUAGES).map((x) => [x, x]),
  language,
  (x) => {
    language = x;
    drawLanguage();
  },
);

/* ---- fields ---- */
const { y, m } = CALENDARS.BS.parts(picker.today);
const lastMonthEnd = iso(CALENDARS.BS.serial(y, m, 1) - 1, "BS");

const CASES = [
  [
    "Value date",
    "The books are closed up to last month, and the future is not open yet. Type a date in a closed month and the field says why it is refused.",
    {
      closedPeriods: [{ to: `BS:${lastMonthEnd}`, message: "Books are closed for this period" }],
      disableFutureDates: true,
    },
    "Closed months and no future dates",
  ],
  [
    "Maturity date",
    "Buttons count days from today. If the result is a weekly off, the field says so and offers the next working day. It also says when the calendar of that year is not final yet.",
    {
      tenorDays: [30, 90, 180, 365],
      warnNonWorking: true,
      warnUnconfirmed: true,
    },
    "30, 90, 180 or 365 days ahead",
  ],
  [
    "Date of birth",
    "Most people type this one. The age under the field makes a wrong decade obvious.",
    { knownDate: true, disableFutureDates: true },
    "Typed, with the age as a check",
  ],
  ["Fiscal period", "A month, a quarter or the whole fiscal year from Shrawan to Ashadh, in one click.", { kind: "period" }, "Month, quarter or fiscal year"],
  [
    "BS only, in Nepali",
    "For a municipality or ministry form: Nepali words and digits, and a BS value on the server.",
    { mode: "BS", calendars: "bs", language: "np" },
    "Municipality and ministry forms",
  ],
];

let current = 0;
let framework = "html";
let version = "";

function drawFramework() {
  const files = snippet(framework, CASES[current][2], { version });
  // the part that has the settings in it; the full set of files is in the playground
  const { file, code } = files.find((x) => /forms\.py|page|DateField|date-field|blade|form\.html|cshtml$/.test(x.file)) || files[0];
  $("np-framework").replaceChildren(codeWindow(file, code));
}

function drawCase() {
  const [title, about, settings] = CASES[current];
  const host = $("np-field");
  NepaliDatePicker.destroyWithin(host);
  const range = Boolean(settings.kind);
  const start = el("input", { id: "np-case", name: "case" });
  const end = range ? el("input", { name: "case_end", ariaLabel: "End date" }) : null;
  host.replaceChildren(el("label", { htmlFor: "np-case" }, title), start, ...(end ? [end] : []));
  new NepaliDatePicker(start, { ...pickerOptions(settings), endInput: end });
  $("np-about").textContent = about;
  drawFramework();
}

choices(
  $("np-cases"),
  CASES.map(([title, , , short], i) => [i, [el("b", {}, title), el("small", {}, short)]]),
  current,
  (i) => {
    current = i;
    drawCase();
  },
);

choices(
  $("np-frameworks"),
  ["html", "react", "vue", "angular", "svelte", "django", "laravel", "spring", "aspnet", "php"].map((id) => [
    id,
    SNIPPETS.find((x) => x.id === id).label.replace(" form", ""),
  ]),
  framework,
  (id) => {
    framework = id;
    drawFramework();
  },
);

/* ---- the check ---- */
$("np-check").addEventListener("click", async (e) => {
  const button = e.currentTarget;
  const say = (text) => ($("np-result").textContent = text);
  button.disabled = true;
  say("Comparing");

  try {
    const { default: init, NepaliDate } = await import("../pkg/npdatetime_wasm.js");
    await init();

    for (let at = FIRST; at <= LAST; at++) {
      const bs = CALENDARS.BS.parts(at);
      const date = new NepaliDate(bs.y, bs.m, bs.d);
      const [year, month, d] = date.toGregorian();
      date.free();
      if (`${year}-${two(month)}-${two(d)}` !== iso(at, "AD")) throw new Error(`They differ on BS ${iso(at, "BS")}`);
    }

    say(`All ${(LAST - FIRST + 1).toLocaleString("en")} days agree.`);
  } catch (error) {
    say(String(error.message || error));
  }

  button.disabled = false;
});

fetch(new URL("../package.json", import.meta.url))
  .then((response) => response.json())
  .then((data) => {
    version = data.version;
    drawFramework();
  })
  .catch(() => {}); // the address without a version is the latest release

choose(day);
drawCase();
