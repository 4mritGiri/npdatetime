/** The patro: a month on the wall, everything about one day, and the whole year with its festivals. */
import { CALENDARS, FIRST, LAST, fiscalQuarter, fiscalYear, iso, toSerial } from "../picker.js";
import { SHORT, WEEKDAYS, chosenDay, drawMonth, el, english, keepDay, nepali, today, weekday } from "./calendar.js";
import { moon, sun, tithi } from "./tithi.js";

const $ = (id) => document.getElementById(id);
const BS = CALENDARS.BS;
const MONTHS = Array.from({ length: 12 }, (_, i) => {
  const first = BS.serial(2083, i + 1, 1);
  return [english.long(first, "BS").split(" ")[0], nepali.long(first, "BS").split(" ")[0]];
});

/* ---- what is printed on a day ---- */
// Days that are marked but are not holidays in our list. [month, day, from this BS year, English, Nepali]
const MARKED_BS = [
  [2, 15, 2065, "Republic Day", "गणतन्त्र दिवस"],
  [9, 27, 1975, "Prithvi Jayanti", "पृथ्वी जयन्ती"],
  [10, 16, 2012, "Martyrs' Day", "शहीद दिवस"],
  [11, 7, 2008, "Democracy Day", "प्रजातन्त्र दिवस"],
];
const MARKED_AD = [
  [3, 8, 2035, "Women's Day", "नारी दिवस"],
  [12, 25, 1975, "Christmas", "क्रिसमस"],
];
let holidays = { names: [], years: {} };

function events(day) {
  const { y, m, d } = BS.parts(day);
  const ad = CALENDARS.AD.parts(day);
  const marked = [...MARKED_BS.filter((x) => x[0] === m && x[1] === d), ...MARKED_AD.filter((x) => x[0] === ad.m && x[1] === ad.d)];
  return [
    ...(holidays.years[y] || []).filter((x) => x[0] === m && x[1] === d).map((x) => ({ en: holidays.names[x[2]][0], ne: holidays.names[x[2]][1], holiday: true })),
    ...marked.filter((x) => y >= x[2]).map(([, , , en, ne]) => ({ en, ne, holiday: false })),
  ];
}

/* ---- one day ---- */
/** The moon as it looks from Nepal: lit on the right while it grows. */
function moonPicture(angle) {
  const grows = angle < 180;
  const bulge = Math.cos((angle * Math.PI) / 180);
  const outer = `M50 6A44 44 0 0 ${grows ? 1 : 0} 50 94`;
  const inner = `A${44 * Math.abs(bulge)} 44 0 0 ${bulge > 0 === grows ? 0 : 1} 50 6`;
  const box = el("div", { className: "np-moon" });
  box.innerHTML = `<svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="44"/><path d="${outer}${inner}"/></svg>`;
  return box;
}

function drawDay() {
  const ad = CALENDARS.AD.parts(day);
  const sky = moon(ad.y, ad.m, ad.d);
  const name = tithi(ad.y, ad.m, ad.d);
  const [sunrise, sunset] = sun(ad.y, ad.m, ad.d);
  const fy = fiscalYear(day);
  const away = day - today();
  const lit = Math.round(50 - 50 * Math.cos((sky.angle * Math.PI) / 180));
  const rows = [
    ["AD", english.long(day, "AD")],
    ["Day", `${WEEKDAYS[weekday(day)]}${away ? `, ${Math.abs(away).toLocaleString("en")} ${Math.abs(away) === 1 ? "day" : "days"} ${away > 0 ? "from now" : "ago"}` : ", today"}`],
    ["Tithi", `${name.en}, until ${sky.until}${sky.nextDay ? " the next day" : ""}`],
    ["Moon", `${lit}% lit`],
    ["Sunrise", sunrise],
    ["Sunset", sunset],
    ["Fiscal year", `${fy}/${String((fy + 1) % 100).padStart(2, "0")}, quarter ${fiscalQuarter(day)}`],
  ];
  $("np-day").replaceChildren(
    el("div", { className: "np-day-head" }, el("div", {}, el("p", { className: "np-big", lang: "ne" }, nepali.long(day, "BS").replace(/,.*/, "")), el("p", { lang: "ne" }, `${nepali.n(BS.parts(day).y)}, ${name.ne}`)), moonPicture(sky.angle)),
    ...events(day).map((x) => el("p", { className: `np-feast${x.holiday ? " holiday" : ""}` }, el("b", { lang: "ne" }, x.ne), ` ${x.en}`)),
    el("dl", { className: "np-answers" }, ...rows.flatMap(([a, b]) => [el("dt", {}, a), el("dd", {}, b)])),
  );
}

/* ---- the year ---- */
function mini(y, m) {
  const first = BS.serial(y, m, 1);
  const rows = [];
  for (let i = -weekday(first); i < BS.len(y, m); i += 7) {
    rows.push(
      el("tr", {}, ...Array.from({ length: 7 }, (_, k) => {
        if (i + k < 0 || i + k >= BS.len(y, m)) return el("td");
        const at = first + i + k;
        const printed = events(at).filter((x) => x.holiday);
        const cell = el("td", { className: [(k % 6 === 0 || printed.length) && "off", printed.length && "feast", at === today() && "today"].filter(Boolean).join(" ") }, nepali.n(i + k + 1));
        if (printed.length) cell.title = printed.map((x) => x.en).join(", ");
        return cell;
      })),
    );
  }
  const open = el("button", { type: "button", ariaLabel: `Open ${MONTHS[m - 1][0]} ${y}` }, el("b", { lang: "ne" }, MONTHS[m - 1][1]), el("small", {}, `${MONTHS[m - 1][0]}, from ${english.long(first, "AD").replace(/,.*/, "")}`));
  open.addEventListener("click", () => {
    choose(first);
    document.querySelector(".np-patro").scrollIntoView();
  });
  return el(
    "div",
    { className: "np-mini" },
    open,
    el("table", { lang: "ne" }, el("thead", {}, el("tr", {}, ...SHORT.map((x, i) => el("th", { scope: "col", abbr: WEEKDAYS[i], className: i % 6 ? "" : "off" }, x[0] === "आ" ? "आ" : [...new Intl.Segmenter("ne").segment(x)][0].segment)))), el("tbody", {}, ...rows)),
  );
}

let drawnYear = 0;
function drawYear(y) {
  if (drawnYear === y) return;
  drawnYear = y;
  $("np-year-title").textContent = `The whole of ${y}`;
  $("np-minis").replaceChildren(...MONTHS.map((_, i) => mini(y, i + 1)));
  $("np-feasts-title").textContent = `Holidays and festivals of ${y}`;
  $("np-feasts-note").textContent = y >= 2075 && y <= 2083 ? "Compared with published calendars." : "Calculated from the sun and the moon. The announced day can be a day earlier or later.";
  const list = [];
  for (let at = BS.serial(y, 1, 1), end = BS.serial(y, 12, BS.len(y, 12)); at <= end; at++) {
    for (const x of events(at).filter((x) => x.holiday)) {
      const open = el("button", { type: "button" }, el("span", {}, english.long(at, "BS").replace(/,.*/, "")), el("b", {}, x.en), el("small", {}, `${WEEKDAYS[weekday(at)]}, ${english.long(at, "AD")}`));
      open.addEventListener("click", () => {
        choose(at);
        document.querySelector(".np-patro").scrollIntoView();
      });
      list.push(el("li", {}, open));
    }
  }
  $("np-feasts").replaceChildren(...list);
}

/* ---- the chosen day ---- */
const asked = new URLSearchParams(location.search).get("date");
let day = (asked && toSerial(asked, "BS")) ?? chosenDay();

function choose(next) {
  day = Math.max(FIRST, Math.min(LAST, next));
  draw();
  const link = new URL(location.href);
  link.searchParams.set("date", `BS:${iso(day, "BS")}`);
  history.replaceState(null, "", link.href.replace("BS%3A", "BS:"));
}
function draw() {
  const { y, m } = BS.parts(day);
  $("np-y").value = y;
  $("np-m").value = m;
  drawMonth($("np-month"), day, today(), choose, events);
  keepDay(day);
  drawDay();
  drawYear(y);
}

$("np-y").append(...Array.from({ length: BS.max - BS.min + 1 }, (_, i) => el("option", { value: BS.min + i }, `${BS.min + i}`)));
$("np-m").append(...MONTHS.map(([en, ne], i) => el("option", { value: i + 1 }, `${ne} ${en}`)));
for (const id of ["np-y", "np-m"]) {
  $(id).addEventListener("change", () => {
    const [y, m] = [Number($("np-y").value), Number($("np-m").value)];
    choose(BS.serial(y, m, Math.min(BS.parts(day).d, BS.len(y, m))));
  });
}
$("np-now").addEventListener("click", () => choose(today()));

document.querySelectorAll("[data-print]").forEach((button) =>
  button.addEventListener("click", () => {
    document.documentElement.dataset.print = button.dataset.print;
    window.print();
  }),
);
// Ctrl+P prints the month.
document.documentElement.dataset.print = "month";
window.addEventListener("afterprint", () => (document.documentElement.dataset.print = "month"));

draw();
fetch(new URL("holidays.json", import.meta.url))
  .then((response) => response.json())
  .then((data) => {
    holidays = data;
    drawnYear = 0;
    draw();
  })
  .catch(() => ($("np-feasts-note").textContent = "The holidays could not be loaded."));
