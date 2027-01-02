/** The patro: a month on the wall, the panchang of a day and of a month, and the whole year with its festivals. */
import { CALENDARS, fiscalQuarter, fiscalYear, toSerial } from "../picker.js";
import { MONTHS, SHORT, WEEKDAYS, drawMonth, el, isOfficial, keepDay, keptDay, longAD, longBS, nepali, today, weekday } from "./calendar.js";
import { SKY, clock, dayOf, events as eventsOf, panchang } from "./panchang.js";

const $ = (id) => document.getElementById(id);
const two = (x) => String(x).padStart(2, "0");
/** The calendar that is shown: the official one, or that of the sky. */
let BS = CALENDARS.BS;
const events = (day) => eventsOf(day, BS);

/** "Dec 31, 2026" without its year. */
const short = (text) => text.replace(/,.*/, "");
/** The time on that day, or with the date when it is on another one. */
const time = (t, day) => `${clock(t)}${dayOf(t) === day ? "" : `, ${short(longAD(dayOf(t)))}`}`;
const both = (x) => [x.name, " ", el("span", { lang: "ne" }, x.nameNp)];
const list = (rows) => el("dl", { className: "np-answers" }, ...rows.flatMap(([name, ...value]) => [el("dt", {}, name), el("dd", {}, el("span", {}, ...value.flat()))]));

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

function drawDay(sky) {
  const { y } = BS.parts(day);
  const fy = isOfficial(day) && fiscalYear(day);
  const away = day - today();
  const [now] = sky.tithi;
  $("np-day").replaceChildren(
    el("div", { className: "np-day-head" }, el("div", {}, el("p", { className: "np-big", lang: "ne" }, short(longBS(day, BS, 1))), el("p", { lang: "ne" }, `${nepali.n(y)}, ${now.nameNp}`)), moonPicture(sky.elongation)),
    ...events(day).map((x) => el("p", { className: `np-feast${x.holiday ? " holiday" : ""}` }, el("b", { lang: "ne" }, x.nameNp), ` ${x.name}`)),
    list([
      ["AD", longAD(day)],
      ...(BS === SKY && isOfficial(day) ? [["Official BS", longBS(day)]] : []),
      ["Day", `${WEEKDAYS[weekday(day)]}${away ? `, ${Math.abs(away).toLocaleString("en")} ${Math.abs(away) === 1 ? "day" : "days"} ${away > 0 ? "from now" : "ago"}` : ", today"}`],
      ["Tithi", `${now.name}, until ${time(now.end, day)}`],
      ["Moon", `${sky.moonLit}% lit`],
      ["Sun", `Rises ${clock(sky.sunrise)}, sets ${clock(sky.sunset)}`],
      ...(fy ? [["Fiscal year", `${fy}/${two((fy + 1) % 100)}, quarter ${fiscalQuarter(day)}`]] : []),
    ]),
  );
}

function drawPanchang(sky) {
  const runs = (parts, more = "") => parts.map((x, i) => el("span", { className: "np-run" }, ...both(x), i ? " " : `${more} `, el("small", {}, `until ${time(x.end, day)}`)));
  const period = ({ start, end }) => `${clock(start)} to ${clock(end)}`;
  const minutes = Math.round((sky.sunset - sky.sunrise) / 60000);
  const group = (title, rows) => el("div", {}, el("h3", {}, title), list(rows));
  $("np-panchang-title").textContent = `Panchang of ${longBS(day, BS)}`;
  $("np-panchang").replaceChildren(
    group("The five parts", [
      ["Tithi", runs(sky.tithi)],
      ["Nakshatra", runs(sky.nakshatra, `, quarter ${sky.nakshatraQuarter}`)],
      ["Yoga", runs(sky.yoga)],
      ["Karana", runs(sky.karana)],
      ["Bar", `${WEEKDAYS[weekday(day)]} `, el("span", { lang: "ne" }, `${SHORT[weekday(day)]}बार`)],
    ]),
    group("Sun and moon", [
      ["Sunrise", clock(sky.sunrise)],
      ["Sunset", clock(sky.sunset)],
      ["Day length", `${Math.floor(minutes / 60)} h ${minutes % 60} min`],
      ["Moonrise", sky.moonrise ? time(sky.moonrise, day) : "None on this day"],
      ["Moonset", sky.moonset ? time(sky.moonset, day) : "None on this day"],
      ["Sun in", both(sky.sunRashi)],
      ["Moon in", runs(sky.moonRashi)],
    ]),
    group("Month and year", [
      ["Lunar month", sky.leapMonth ? "Leap month (adhik) of " : "", both(sky.lunarMonth)],
      ["Paksha", both(sky.paksha), sky.paksha.name === "Shukla" ? ", the moon grows" : ", the moon shrinks"],
      ...(sky.sankranti ? [["Sankranti", both(sky.sankranti), ` at ${time(sky.sankranti.at, day)}`]] : []),
      ["Ritu", both(sky.ritu)],
      ["Ayana", both(sky.ayana)],
      ["Nepal Sambat", sky.nepalSambat > 0 ? String(sky.nepalSambat) : "Not yet begun"],
      ["Shaka Sambat", sky.shakaSambat > 0 ? String(sky.shakaSambat) : "Not yet begun"],
      ["Kali year", String(sky.kaliYear)],
    ]),
    group("Times of the day", [
      ["Brahma muhurta", period(sky.brahmaMuhurta)],
      ["Abhijit muhurta", period(sky.abhijitMuhurta)],
      ["Rahu kaal", period(sky.rahuKaal)],
      ["Yamaganda", period(sky.yamaganda)],
      ["Gulika kaal", period(sky.gulikaKaal)],
    ]),
  );
}

/* ---- the panchang of the whole month ---- */
let drawnTable = "";
function drawTable() {
  const { y, m } = BS.parts(day);
  $("np-table-title").textContent = `Panchang of every day of ${MONTHS[m - 1][0]} ${y}`;
  const key = `${y}-${m}-${BS === SKY}`;
  if (!$("np-table-box").open || drawnTable === key) return;
  drawnTable = key;
  const first = BS.serial(y, m, 1);
  const rows = Array.from({ length: BS.len(y, m) }, (_, i) => {
    const at = first + i;
    const sky = panchang(at);
    // what ends before the next sunrise, or the one that is there all day
    const ends = (parts) => {
      const some = parts.slice(0, -1);
      return el("td", {}, ...(some.length ? some : parts).map((x) => el("span", { className: "np-run" }, el("span", { lang: "ne" }, x.nameNp), " ", el("small", {}, time(x.end, at)))));
    };
    const plain = (t) => el("td", {}, t ? time(t, at) : "–");
    return el(
      "tr",
      { className: weekday(at) % 6 ? "" : "off" },
      el("th", { scope: "row" }, el("b", { lang: "ne" }, nepali.n(i + 1)), ` ${WEEKDAYS[weekday(at)].slice(0, 3)}`, el("small", {}, short(longAD(at)))),
      ...[sky.tithi, sky.nakshatra, sky.yoga, sky.karana, sky.moonRashi].map(ends),
      ...[sky.sunrise, sky.sunset, sky.moonrise, sky.moonset].map(plain),
    );
  });
  const heads = ["Day", "Tithi until", "Nakshatra until", "Yoga until", "Karana until", "Moon in, until", "Sunrise", "Sunset", "Moonrise", "Moonset"];
  $("np-table").replaceChildren(el("table", {}, el("thead", {}, el("tr", {}, ...heads.map((x) => el("th", { scope: "col" }, x)))), el("tbody", {}, ...rows)));
}

/* ---- the year ---- */
function mini(y, m) {
  const first = BS.serial(y, m, 1);
  const length = BS.len(y, m);
  const rows = [];
  for (let i = -weekday(first); i < length; i += 7) {
    rows.push(
      el("tr", {}, ...Array.from({ length: 7 }, (_, k) => {
        if (i + k < 0 || i + k >= length) return el("td");
        const at = first + i + k;
        const printed = events(at).filter((x) => x.holiday);
        const cell = el("td", { className: [(k % 6 === 0 || printed.length) && "off", printed.length && "feast", at === today() && "today"].filter(Boolean).join(" ") }, nepali.n(i + k + 1));
        if (printed.length) cell.title = printed.map((x) => x.name).join(", ");
        return cell;
      })),
    );
  }
  const open = el("button", { type: "button", ariaLabel: `Open ${MONTHS[m - 1][0]} ${y}` }, el("b", { lang: "ne" }, MONTHS[m - 1][1]), el("small", {}, `${MONTHS[m - 1][0]}, from ${short(longAD(first))}`));
  open.addEventListener("click", () => goTo(first));
  return el(
    "div",
    { className: "np-mini" },
    open,
    el("table", { lang: "ne" }, el("thead", {}, el("tr", {}, ...SHORT.map((x, i) => el("th", { scope: "col", abbr: WEEKDAYS[i], className: i % 6 ? "" : "off" }, x[0] === "आ" ? "आ" : [...new Intl.Segmenter("ne").segment(x)][0].segment)))), el("tbody", {}, ...rows)),
  );
}

let drawnYear = "";
function drawYear(y) {
  const key = `${y}-${BS === SKY}`;
  if (drawnYear === key) return;
  drawnYear = key;
  $("np-year-title").textContent = `The whole of ${y}`;
  $("np-minis").replaceChildren(...MONTHS.map((_, i) => mini(y, i + 1)));
  $("np-feasts-title").textContent = `Holidays and festivals of ${y}`;
  $("np-feasts-note").textContent = `Holidays are red. ${y >= 2075 && y <= 2083 ? "They were compared with published calendars." : "Calculated from the sun and the moon. The announced day can be a day earlier or later."}`;
  const rows = [];
  for (let at = BS.serial(y, 1, 1), end = BS.serial(y, 12, BS.len(y, 12)); at <= end; at++) {
    for (const x of events(at)) {
      const open = el("button", { type: "button", className: x.holiday ? "holiday" : "" }, el("span", {}, short(longBS(at, BS))), el("b", {}, x.name), el("small", {}, `${WEEKDAYS[weekday(at)]}, ${longAD(at)}`));
      open.addEventListener("click", () => goTo(at));
      rows.push(el("li", {}, open));
    }
  }
  $("np-feasts").replaceChildren(...rows);
}

/* ---- the chosen day ---- */
let day = today();

/** Whether website/previews.mjs made a page for the day. Its address has no "?", so a shared link shows that day. */
function hasPage() {
  const { y } = BS.parts(day);
  return BS !== SKY && y >= BS.parts(today() - 90).y && y <= BS.parts(today()).y + 1;
}

function choose(next) {
  day = Math.max(BS.serial(BS.min, 1, 1), Math.min(BS.serial(BS.max, 12, BS.len(BS.max, 12)), next));
  draw();
  const { y, m, d } = BS.parts(day);
  const date = `${String(y).padStart(4, "0")}-${two(m)}-${two(d)}`;
  const link = new URL(hasPage() ? date : `./?date=BS:${date}${BS === SKY ? "&calendar=astronomical" : ""}`, location.href);
  link.hash = location.hash;
  history.replaceState(null, "", link);
  document.querySelector("link[rel=canonical]").href = link; // what a phone shares
}
function goTo(next) {
  choose(next);
  document.querySelector(".np-patro").scrollIntoView();
}
function draw() {
  const { y, m } = BS.parts(day);
  const sky = panchang(day);
  $("np-y").value = y;
  $("np-y").min = BS.min;
  $("np-y").max = BS.max;
  $("np-m").value = m;
  $("np-c").value = BS === SKY ? "astronomical" : "official";
  $("np-sky").hidden = BS !== SKY;
  drawMonth($("np-month"), day, today(), choose, events, BS);
  keepDay(day);
  drawDay(sky);
  drawPanchang(sky);
  drawTable();
  drawYear(y);
}

$("np-m").append(...MONTHS.map(([en, ne], i) => el("option", { value: i + 1 }, `${ne} ${en}`)));
for (const id of ["np-y", "np-m"]) {
  $(id).addEventListener("change", () => {
    const y = Math.max(SKY.min, Math.min(SKY.max, Math.round(Number($("np-y").value)) || BS.parts(day).y));
    const m = Number($("np-m").value);
    // The official calendar ends, the sky does not.
    if (y < BS.min || y > BS.max) BS = SKY;
    choose(BS.serial(y, m, Math.min(BS.parts(day).d, BS.len(y, m))));
  });
}
$("np-c").addEventListener("change", () => {
  BS = $("np-c").value === "astronomical" ? SKY : CALENDARS.BS;
  choose(day);
});
$("np-now").addEventListener("click", () => choose(today()));
$("np-table-box").addEventListener("toggle", drawTable);

document.querySelectorAll("[data-print]").forEach((button) =>
  button.addEventListener("click", () => {
    document.documentElement.dataset.print = button.dataset.print;
    window.print();
  }),
);
// Ctrl+P prints the month.
document.documentElement.dataset.print = "month";
window.addEventListener("afterprint", () => (document.documentElement.dataset.print = "month"));

/** The day and the calendar of the link, or the day of the other pages. */
function start() {
  const link = new URLSearchParams(location.search);
  const asked = link.get("date");
  const [, ...numbers] = (/^(?:BS:)?(\d{1,4})-(\d{1,2})-(\d{1,2})$/i.exec(asked ?? "") || []).map(Number);
  const [y, m, d] = numbers;
  const inSky = y >= SKY.min && m >= 1 && m <= 12 && d >= 1 && d <= SKY.len(y, m);
  if (link.get("calendar") === "astronomical") {
    BS = SKY;
    return inSky ? SKY.serial(y, m, d) : keptDay();
  }
  const official = asked ? toSerial(asked, "BS") : null;
  if (official !== null) return official;
  if (inSky && (y < BS.min || y > BS.max)) {
    BS = SKY;
    return SKY.serial(y, m, d);
  }
  const kept = keptDay();
  if (!isOfficial(kept)) BS = SKY;
  return kept;
}
choose(start());
