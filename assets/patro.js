/** The patro: a month on the wall, the panchang of a day and of a month, and the whole year with its festivals. */
import { CALENDARS, fiscalQuarter, fiscalYear, toSerial } from "../picker.js";
import { MONTHS, SHORT, WEEKDAYS, drawMonth, el, isOfficial, keepDay, keptDay, longAD, longBS, nepali, today, weekday } from "./calendar.js";
import { drawMoon, face, moonMonth, moonWay, ready } from "./moon.js";
import { copy, picture, save } from "./picture.js";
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
const PARTS = [["Tithi", "tithi"], ["Nakshatra", "nakshatra"], ["Yoga", "yoga"], ["Karana", "karana"]];
/** What is there at a moment after the sunrise of `from`, and what comes after it. */
function at(part, moment, from) {
  const runs = [];
  // A tithi or nakshatra can last from before one sunrise until after the next.
  for (let d = from; d < from + 3; d++) runs.push(...panchang(d)[part].filter((x) => x.name !== runs.at(-1)?.name));
  const i = runs.findIndex((x) => x.end > moment);
  return [runs[i], runs[i + 1]];
}

/** The five parts under the day: of this minute for today, and at sunrise for other days. */
function drawNow() {
  const live = day === today();
  const { sunrise } = panchang(day);
  // The middle of this minute, so that a part is over in the minute that is shown as its end.
  const moment = live ? Math.floor(Date.now() / 60000) * 60000 + 29999 : sunrise;
  // A day of the panchang begins at sunrise, so the early morning belongs to the day before.
  const from = moment < sunrise ? day - 1 : day;
  $("np-now-parts").replaceChildren(
    el("h2", {}, live ? "Panchang now" : "Panchang at sunrise", " ", el("small", {}, `${time(moment, day)}${live ? " in Nepal" : ""}`)),
    list([
      ...PARTS.map(([title, part]) => {
        const [now, next] = at(part, moment, from);
        return [title, el("span", { className: "np-run" }, ...both(now)), el("small", {}, `until ${time(now.end, day)}, then ${next.name}`)];
      }),
      ["Bar", el("span", { className: "np-run" }, `${WEEKDAYS[weekday(day)]} `, el("span", { lang: "ne" }, `${SHORT[weekday(day)]}बार`))],
    ]),
  );
}

function drawDay(sky) {
  const { y } = BS.parts(day);
  const fy = isOfficial(day) && fiscalYear(day);
  const away = day - today();
  const [now] = sky.tithi;
  $("np-day").replaceChildren(
    el("div", { className: "np-day-head" }, el("div", {}, el("p", { className: "np-big", lang: "ne" }, short(longBS(day, BS, 1))), el("p", { lang: "ne" }, `${nepali.n(y)}, ${now.nameNp}`)), el("div", { className: "np-moon" }, face(88, sky.elongation))),
    ...events(day).map((x) => el("p", { className: `np-feast${x.holiday ? " holiday" : ""}` }, el("b", { lang: "ne" }, x.nameNp), ` ${x.name}`)),
    list([
      ["AD", longAD(day)],
      ...(BS === SKY && isOfficial(day) ? [["Official BS", longBS(day)]] : []),
      ["Day", `${WEEKDAYS[weekday(day)]}${away ? `, ${Math.abs(away).toLocaleString("en")} ${Math.abs(away) === 1 ? "day" : "days"} ${away > 0 ? "from now" : "ago"}` : ", today"}`],
      ["Moon", el("span", { className: "np-run" }, ...both(sky.moonPhase)), el("small", {}, `${sky.moonLit}% lit`)],
      ["Sun", `Rises ${clock(sky.sunrise)}, sets ${clock(sky.sunset)}`],
      ...(fy ? [["Fiscal year", `${fy}/${two((fy + 1) % 100)}, quarter ${fiscalQuarter(day)}`]] : []),
    ]),
    // changes each minute, so a screen reader must not read it out each time
    el("div", { id: "np-now-parts", ariaLive: "off" }),
  );
}

/* ---- the ways of the sun and the moon, and the eight parts of the day ---- */
const SVG = "http://www.w3.org/2000/svg";
const shape = (name, attributes) => {
  const node = document.createElementNS(SVG, name);
  for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, value);
  return node;
};
/** A point of the curve, `t` from 0 at the rise to 1 at the set. */
const onCurve = (t) => [24 + 432 * t, 124 - 96 * Math.sin(Math.PI * t)];
const curve = (to) => Array.from({ length: 61 }, (_, i) => onCurve((to * i) / 60).map((x) => x.toFixed(1)).join(" ")).join("L");

/** A way over the sky in the figure `id`. `gone` is the moment until which it is done, if any; `mark(x, y)` draws what is there. */
function drawWay(id, { from, to, gone, says, labels, mark }) {
  const svg = shape("svg", { viewBox: "0 0 480 146", "aria-hidden": "true" });
  svg.append(shape("path", { class: "all", d: `M${curve(1)}Z` }));
  const part = gone === null ? 0 : (gone - from) / (to - from);
  if (part > 0) svg.append(shape("path", { class: "gone", d: `M${curve(Math.min(1, part))}L${onCurve(Math.min(1, part))[0].toFixed(1)} 124L24 124Z` }));
  svg.append(shape("path", { class: "ground", d: "M6 124H474" }), shape("path", { class: "way", d: `M${curve(1)}` }));
  if (part > 0 && part < 1) svg.append(...mark(...onCurve(part)));
  $(id).replaceChildren(el("figcaption", {}, says), svg, el("div", {}, ...labels.map(([name, text]) => el("span", {}, `${name} `, el("b", {}, text)))));
}

function drawSun() {
  const { sunrise, sunset } = panchang(day);
  const length = (ms) => `${Math.floor(Math.round(ms / 60000) / 60)} h ${Math.round(ms / 60000) % 60} min`;
  const now = Date.now();
  const shines = day === today() && now > sunrise && now < sunset;
  drawWay("np-sun", {
    from: sunrise,
    to: sunset,
    gone: day === today() ? now : null,
    says: `${length(sunset - sunrise)} of daylight${shines ? `, ${length(sunset - now)} left` : ""}`,
    labels: [["Sunrise", clock(sunrise)], ["Midday", clock((sunrise + sunset) / 2)], ["Sunset", clock(sunset)]],
    mark: (cx, cy) => [shape("circle", { class: "glow", cx, cy, r: 17 }), shape("circle", { class: "sun", cx, cy, r: 9 })],
  });
}

/** Today: the way the moon is on, or the next one. Another day: the one that begins on that day, or else the next. */
function drawMoonWay() {
  const live = day === today();
  const { moonrise, sunrise } = panchang(day);
  const way = moonWay(live ? Date.now() : moonrise ? moonrise + 60000 : sunrise, live, sunrise);
  drawWay("np-moonway", {
    ...way,
    mark(x, y) {
      const disc = shape("image", { x: x - 13, y: y - 13, width: 26, height: 26, href: face(48, way.elongation).toDataURL() });
      return [shape("circle", { class: "glow", cx: x, cy: y, r: 19 }), disc];
    },
  });
}

/** The moon of this second today, and at sunrise on another day. */
function drawLuna() {
  const live = day === today();
  const { sunrise, moonPhase } = panchang(day);
  drawMoon($("np-luna"), live ? Date.now() : sunrise, moonPhase, live);
}

/** Choghadiya: eight parts of the day or the night. The one of this minute is marked. */
function drawEight(id, parts) {
  const now = day === today() ? Date.now() : 0;
  const rows = parts.map((x, i) => {
    const current = now >= x.start && now < x.end;
    return el(
      "tr",
      { className: [x.good && "good", current && "now"].filter(Boolean).join(" ") },
      el("td", {}, String(i + 1)),
      el("td", {}, clock(x.start)),
      el("td", {}, clock(x.end)),
      el("th", { scope: "row" }, ...both(x), ...(current ? [" ", el("small", {}, "now")] : [])),
      el("td", {}, x.good ? "Good" : ""),
    );
  });
  const heads = ["Part", "From", "To", "Name", "Result"].map((x) => el("th", { scope: "col" }, x));
  $(id).replaceChildren(el("table", {}, el("thead", {}, el("tr", {}, ...heads)), el("tbody", {}, ...rows)));
}
function drawClock() {
  const sky = panchang(day);
  drawNow();
  drawSun();
  drawMoonWay();
  drawEight("np-eight-day", sky.dayChoghadiya);
  drawEight("np-eight-night", sky.nightChoghadiya);
}

function drawPanchang(sky) {
  const runs = (parts, more = "") => parts.map((x, i) => el("span", { className: "np-run" }, ...both(x), i ? " " : `${more} `, el("small", {}, `until ${time(x.end, day)}`)));
  const period = ({ start, end }) => `${clock(start)} to ${clock(end)}`;
  const minutes = Math.round((sky.sunset - sky.sunrise) / 60000);
  const group = (title, rows, ...more) => el("div", {}, el("h3", {}, title), list(rows), ...more);
  const eight = (id, title, titleNp) => el("div", {}, el("h3", {}, title, " ", el("span", { lang: "ne" }, titleNp)), el("div", { id, className: "np-eight" }));
  $("np-panchang-title").textContent = `Panchang of ${longBS(day, BS)}`;
  $("np-panchang").replaceChildren(
    el("div", {},
      group("The five parts", [
        ["Tithi", runs(sky.tithi)],
        ["Nakshatra", runs(sky.nakshatra, `, quarter ${sky.nakshatraQuarter}`)],
        ["Yoga", runs(sky.yoga)],
        ["Karana", runs(sky.karana)],
        ["Bar", `${WEEKDAYS[weekday(day)]} `, el("span", { lang: "ne" }, `${SHORT[weekday(day)]}बार`)],
      ], el("figure", { id: "np-sun", className: "np-sun" })),
      group("Times of the day", [
        ["Brahma muhurta", period(sky.brahmaMuhurta)],
        ["Abhijit muhurta", period(sky.abhijitMuhurta)],
        ["Rahu kaal", period(sky.rahuKaal)],
        ["Yamaganda", period(sky.yamaganda)],
        ["Gulika kaal", period(sky.gulikaKaal)],
      ]),
    ),
    el("div", {},
      group("Sun and moon", [
        ["Sunrise", clock(sky.sunrise)],
        ["Sunset", clock(sky.sunset)],
        ["Day length", `${Math.floor(minutes / 60)} h ${minutes % 60} min`],
        ["Moonrise", sky.moonrise ? time(sky.moonrise, day) : "None on this day"],
        ["Moonset", sky.moonset ? time(sky.moonset, day) : "None on this day"],
        ["Moon phase", both(sky.moonPhase), ` ${sky.moonLit}% lit`],
        ["Sun in", both(sky.sunRashi)],
        ["Moon in", runs(sky.moonRashi)],
      ], el("figure", { id: "np-moonway", className: "np-sun np-moonway" })),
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
    ),
    eight("np-eight-day", "Choghadiya of the day", "दिन फल"),
    eight("np-eight-night", "Choghadiya of the night", "रात्रि फल"),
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
const turnModel = moonMonth($("np-orbit"));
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
  drawClock();
  $("np-luna-title").textContent = day === today() ? "The moon now" : `The moon at sunrise of ${longBS(day, BS)}`;
  drawLuna();
  turnModel(sky.elongation, sky.moonPhase);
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

/* ---- the calendar as a picture ---- */
/** "patro-2083-09", or with the day. */
function fileName(withDay) {
  const { y, m, d } = BS.parts(day);
  return `patro-${y}-${two(m)}${withDay ? `-${two(d)}` : ""}.png`;
}
const BACK = ".np-page.np-patro { background: var(--np-paper) var(--np-fibre, none); } .np-day { padding-top: 46px; }";
const PICTURES = {
  month: () => picture($("np-month"), { width: 1080, css: `${BACK} .np-page.np-patro { padding: 14px 40px 56px; }` }),
  day: () => picture(document.querySelector(".np-patro-month"), { width: 1500, css: `${BACK} .np-page.np-patro { padding: 14px 44px 56px; } .np-patro-month { grid-template-columns: minmax(0, 1fr) 370px; }` }),
  /** As large as the screen. It stays for a month, so no day is marked. */
  wallpaper() {
    const ratio = screen.width / screen.height;
    const [width, height] = ratio > 1 ? [Math.round(900 * ratio), 900] : [760, Math.round(760 / ratio)];
    return picture($("np-month"), {
      width,
      height,
      scale: (screen.width * devicePixelRatio) / width,
      css: `${BACK} .np-page.np-patro { background-color: color-mix(in srgb, var(--np-line) 50%, var(--np-paper)); display: grid; align-content: ${ratio > 1 ? "center" : "end"}; justify-content: center; padding: 0 0 ${ratio > 1 ? 24 : Math.round(height * 0.14)}px; }
        .np-wall { width: ${ratio > 1 ? Math.min(820, width - 80) : 690}px; } .np-ring { display: none; } .np-month td .today { background: none; }`,
    });
  },
};

function addTools() {
  const said = el("span", { className: "np-said", role: "status" });
  let wait;
  const say = (text, stay = 2500) => {
    clearTimeout(wait);
    said.textContent = text;
    wait = setTimeout(() => (said.textContent = ""), stay);
  };
  const act = (label, title, work) => {
    const button = el("button", { type: "button", title }, label);
    button.addEventListener("click", async () => {
      if (tools.getAttribute("aria-busy")) return;
      tools.setAttribute("aria-busy", "true");
      say("Drawing…", 60000);
      try {
        say(...(await work()));
      } catch (error) {
        console.error(error);
        say("The picture could not be made in this browser.", 6000);
      }
      tools.removeAttribute("aria-busy");
    });
    return button;
  };
  const copyOf = (kind) => async () => ((await copy(PICTURES[kind], fileName(kind === "day"))) === "copied" ? ["Copied. Paste it anywhere."] : ["Saved as a picture.", 5000]);
  const wallpaper = async () => {
    const blob = await PICTURES.wallpaper();
    const file = new File([blob], fileName(), { type: "image/png" });
    if (matchMedia("(pointer: coarse)").matches && navigator.canShare?.({ files: [file] })) {
      try {
        await navigator.share({ files: [file] });
        return ["", 0];
      } catch (error) {
        if (error.name === "AbortError") return ["", 0];
      }
    }
    save(blob, file.name);
    return ["Saved in the size of your screen. Right-click the file to set it as your background.", 9000];
  };
  const tools = el(
    "div",
    { className: "np-tools", role: "group", ariaLabel: "The calendar as a picture" },
    act("Copy calendar", "Copy the calendar as a picture", copyOf("month")),
    act("Copy with day", "Copy the calendar and the chosen day as a picture", copyOf("day")),
    act("Wallpaper", "Save the month as a picture in the size of your screen", wallpaper),
    said,
  );
  $("np-month").append(tools);
}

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
addTools();

/* ---- the clock ---- */
let shownToday = today();
function tick() {
  const date = today();
  if (date !== shownToday) {
    // after midnight: go on to the new day, or only move the ring
    const follow = day === shownToday;
    shownToday = date;
    drawnYear = "";
    if (follow) choose(date);
    else draw();
  } else if (day === date) drawClock();
}
(function wait() {
  setTimeout(() => {
    tick();
    wait();
  }, 60000 - (Date.now() % 60000) + 50);
})();
ready.then(drawMoonWay); // the moon on the curve is a copy of a face, so it has to be made again with the photo
// The moon moves each second, while someone can see it.
let lunaInView = false;
new IntersectionObserver(([x]) => (lunaInView = x.isIntersecting)).observe($("np-luna"));
setInterval(() => lunaInView && !document.hidden && day === today() && day === shownToday && drawLuna(), 1000);
// Timers sleep in a hidden page.
document.addEventListener("visibilitychange", () => document.hidden || tick());
