/** The sky page: the sun and the moon at a moment, the map of the stars, and the light of the day, the month and the year. */
import NepaliDatePicker, { CALENDARS, iso, toSerial } from "../picker.js";
import { MONTHS, WEEKDAYS, chosenDay, el, isOfficial, keepDay, longAD, longBS, nepali, today, weekday } from "./calendar.js";
import { SECONDS, WINDS, drawMoon } from "./moon.js";
import { clock, dayOf, midnight, moon, moonPhase, panchang, seasons, sky, sunDay } from "./panchang.js";
import { skyMap } from "./skymap.js";

const $ = (id) => document.getElementById(id);
const BS = CALENDARS.BS;
const [MINUTE, HOUR, DAY] = [60000, 3600000, 86400000];
const short = (text) => text.replace(/,.*/, "");
/** "Poush 18, Jan 2" */
const bothDates = (day) => `${short(longBS(day))}, ${short(longAD(day))}`;
/** "10 h 25 min", with seconds or without. */
function length(ms, seconds) {
  const all = Math.round(Math.abs(ms) / (seconds ? 1000 : MINUTE)) * (seconds ? 1 : 60);
  const parts = [[Math.floor(all / 3600), "h"], [Math.floor(all / 60) % 60, "min"], ...(seconds ? [[all % 60, "s"]] : [])].filter(([x]) => x);
  return parts.map(([x, unit]) => `${x} ${unit}`).join(" ") || (seconds ? "0 s" : "0 min");
}
const wind = (azimuth) => WINDS[Math.round(azimuth / 45) % 8];
const arrow = (azimuth) => {
  const node = el("i", { className: "np-arrow", ariaHidden: "true" }, "↑");
  node.style.transform = `rotate(${azimuth}deg)`;
  return node;
};
const list = (rows) => el("dl", { className: "np-answers" }, ...rows.flatMap(([name, ...value]) => [el("dt", {}, name), el("dd", {}, el("span", {}, ...value))]));
const SVG = "http://www.w3.org/2000/svg";
const shape = (name, attributes, ...children) => {
  const node = document.createElementNS(SVG, name);
  for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, value);
  node.append(...children);
  return node;
};

/* ---- the light of a day ---- */
// From the night to the day. The chart, its words and the list have the same colours, --np-light-0 to 4 in site.css.
const STAGES = ["Night", "Astronomical twilight", "Nautical twilight", "Civil twilight", "Daylight"];
/** When each light of a day begins: [[moment, stage], …], from one midnight to the next. */
function lights(day) {
  const x = sunDay(day);
  return [[midnight(day), 0], [x.astronomicalDawn, 1], [x.nauticalDawn, 2], [x.civilDawn, 3], [x.sunrise, 4], [x.sunset, 3], [x.civilDusk, 2], [x.nauticalDusk, 1], [x.astronomicalDusk, 0], [midnight(day + 1), 0]];
}
const lightAt = (moment) => lights(dayOf(moment)).findLast(([from]) => from <= moment)?.[1] ?? 0;
const daylight = (day) => sunDay(day).sunset - sunDay(day).sunrise;

/* ---- the moment that is shown ---- */
let moment = Date.now();
let live = true;
let day = today();
const drawMap = skyMap($("np-map"), (next) => {
  stop();
  show(next);
});

function put(node, text) {
  if (node.textContent !== text) node.textContent = text;
}

/** The sun as a card, like drawMoon() of moon.js. */
function drawSun() {
  const box = $("np-sol");
  const { sun } = sky(moment);
  const { sunrise, sunset, noon } = sunDay(day);
  const stage = lightAt(moment);
  const change = daylight(day) - daylight(day - 1);
  const year = CALENDARS.AD.parts(day).y;
  const next = [...seasons(year), ...seasons(year + 1)].find((x) => x.at > moment);
  const turn = (at) => `${clock(at)}, ${Math.round(sky(at).sun.azimuth)}° ${wind(sky(at).sun.azimuth)}`;
  const rows = {
    Time: live ? SECONDS.format(moment) : clock(moment),
    Direction: `${sun.azimuth.toFixed(1)}° ${wind(sun.azimuth)}`,
    Height: `${Math.abs(sun.altitude).toFixed(1)}° ${sun.altitude < 0 ? "below" : "above"} the horizon`,
    Distance: `${(sun.distance / 1e6).toFixed(3)} million km`,
    Sunrise: turn(sunrise),
    Highest: `${clock(noon)}, ${sky(noon).sun.altitude.toFixed(1)}°`,
    Sunset: turn(sunset),
    [next.name]: `${clock(next.at)}, ${longAD(dayOf(next.at))}`,
  };
  const key = Object.keys(rows).join();
  if (box.dataset.rows !== key) {
    box.dataset.rows = key;
    box.replaceChildren(
      el("div", { className: "np-luna-face np-sol-face" }, el("div", {}, el("i")), el("b"), el("span")),
      el("dl", { className: "np-answers" }, ...Object.keys(rows).flatMap((name) => [el("dt", {}, name), el("dd", {}, el("span"), ...(name === "Direction" ? [arrow(0)] : []))])),
    );
  }
  const [face, name, says] = box.firstChild.children;
  face.style.setProperty("--up", Math.max(0, Math.min(1, (sun.altitude + 18) / 24)).toFixed(3));
  put(name, STAGES[stage]);
  put(says, stage === 4 ? `${length(sunset - moment)} left` : `Day of ${length(daylight(day))}, ${length(change, true)} ${change < 0 ? "shorter" : "longer"}`);
  box.querySelectorAll("dd > span").forEach((node, i) => put(node, Object.values(rows)[i]));
  box.querySelector(".np-arrow").style.transform = `rotate(${sun.azimuth}deg)`;
}

/* ---- charts ---- */
/** A chart that is drawn again when its box has another width, so that its words keep their size. */
function chart(box, draw) {
  let width = 0;
  const again = () => width && draw(width);
  new ResizeObserver(([x]) => {
    const next = Math.round(x.contentRect.width);
    if (next !== width) {
      width = next;
      again();
    }
  }).observe(box);
  return again;
}
const hourName = (h) => `${h % 12 || 12} ${h % 24 < 12 ? "AM" : "PM"}`;

/* the day: one scale of height for the sun and the moon, on the light of each hour */
const TALL = 300;
const TOP = 0;
const yOf = (altitude) => TOP + ((90 - altitude) / 180) * (TALL - TOP - 24);
let moveDay = () => {};
const drawDayGraph = chart($("np-day-graph"), (width) => {
  const [from, to] = [midnight(day), midnight(day + 1)];
  const x = (at) => ((at - from) / (to - from)) * width;
  const svg = shape("svg", { viewBox: `0 0 ${width} ${TALL}`, width, height: TALL, "aria-hidden": "true" });
  const steps = lights(day);
  steps.slice(0, -1).forEach(([at, stage], i) => svg.append(shape("rect", { x: x(at), y: TOP, width: x(steps[i + 1][0]) - x(at) + 0.5, height: TALL - TOP - 24, class: `light-${stage}` })));
  const half = yOf(0);
  svg.append(shape("rect", { class: "ground", x: 0, y: half, width, height: TALL - 24 - half }));
  for (const h of [30, 60, -30, -60]) svg.append(shape("path", { class: "grid", d: `M0 ${yOf(h)}H${width}` }), shape("text", { x: 6, y: yOf(h) - 4 }, `${h}°`.replace("-", "−")));
  svg.append(shape("path", { class: "horizon", d: `M0 ${half}H${width}` }), shape("text", { x: 6, y: half - 5 }, "Horizon"));
  const every = width < 560 ? 6 : width < 900 ? 3 : 2;
  for (let h = 0; h <= 24; h += every) svg.append(shape("text", { class: "hour", x: Math.min(width - 2, Math.max(2, (h / 24) * width)), y: TALL - 6, "text-anchor": h === 0 ? "start" : h === 24 ? "end" : "middle" }, hourName(h)));

  const count = 144;
  const points = Array.from({ length: count + 1 }, (_, i) => sky(from + ((to - from) * i) / count));
  for (const body of ["moon", "sun"]) {
    const path = points.map((p, i) => `${((i / count) * width).toFixed(1)} ${yOf(p[body].altitude).toFixed(1)}`).join("L");
    const best = points.reduce((a, p, i) => (p[body].altitude > points[a][body].altitude ? i : a), 0);
    const at = Math.max(24, Math.min(width - 24, (best / count) * width));
    const top = yOf(points[best][body].altitude);
    svg.append(shape("path", { class: "edge", d: `M${path}` }), shape("path", { class: body, d: `M${path}` }));
    svg.append(shape("text", { class: "name", x: at, y: top < 26 ? top + 22 : top - 11, "text-anchor": "middle" }, body === "sun" ? "Sun" : "Moon"));
  }
  const line = shape("path", { class: "cursor", d: `M0 ${TOP}V${TALL - 24}` });
  const dots = { sun: shape("circle", { class: "dot-sun", r: 8 }), moon: shape("circle", { class: "dot-moon", r: 7 }) };
  svg.append(line, dots.moon, dots.sun);
  const slider = el("input", { type: "range", min: 0, max: 1439, step: 5, ariaLabel: "Time of the day" });
  slider.addEventListener("input", () => show(from + slider.value * MINUTE));
  const says = el("div", { className: "np-graph-says" }, ...["Time", "Light", "Sun", "Moon"].map((name) => el("span", {}, `${name} `, el("b"))));
  const plot = el("div", { className: "np-plot" }, slider, svg);
  const follow = (e) => show(Math.round((from + (Math.max(0, Math.min(1, (e.clientX - plot.getBoundingClientRect().left) / width)) * (to - from - 1))) / MINUTE) * MINUTE);
  // The mouse only looks at a time, a click or a finger chooses it.
  let before = null;
  plot.addEventListener("pointermove", (e) => {
    if (e.pointerType !== "mouse") return e.buttons && follow(e);
    if (running) return;
    before ??= { moment, live };
    follow(e);
  });
  plot.addEventListener("pointerdown", (e) => {
    stop();
    follow(e);
    before = { moment, live };
  });
  plot.addEventListener("pointerleave", () => {
    if (before && !running) show(before.live ? Date.now() : before.moment, before.live);
    before = null;
  });
  $("np-day-graph").replaceChildren(says, plot);
  moveDay = () => {
    const at = Math.max(0, Math.min(width, x(moment)));
    const now = sky(moment);
    line.setAttribute("transform", `translate(${at} 0)`);
    for (const body of ["sun", "moon"]) {
      dots[body].setAttribute("cx", at);
      dots[body].setAttribute("cy", yOf(now[body].altitude));
    }
    if (document.activeElement !== slider) slider.value = Math.round((moment - from) / MINUTE);
    const place = ({ altitude, azimuth }) => `${altitude.toFixed(0).replace("-0", "0").replace("-", "−")}°, ${wind(azimuth)}`;
    const texts = [clock(moment), STAGES[lightAt(moment)], place(now.sun), place(now.moon)];
    slider.setAttribute("aria-valuetext", `${texts[0]}, sun ${texts[2]}, moon ${texts[3]}`);
    says.querySelectorAll("b").forEach((node, i) => put(node, texts[i]));
  };
  moveDay();
});

function drawLight() {
  const steps = lights(day);
  $("np-light").replaceChildren(
    el("table", { className: "np-stages" }, el("tbody", {}, ...steps.slice(0, -1).map(([at, stage], i) => {
      const end = steps[i + 1][0];
      return el("tr", {}, el("th", { scope: "row" }, el("i", { className: `light-${stage}`, ariaHidden: "true" }), STAGES[stage]), el("td", {}, `${clock(at)} to ${clock(end)}`), el("td", {}, length(end - at)));
    }))),
  );
  const now = daylight(day);
  const than = (other, name) => {
    const more = now - daylight(other);
    return Math.abs(more) < 500 ? `As long as ${name}` : `${length(more, true)} ${more > 0 ? "longer" : "shorter"} than ${name}`;
  };
  const year = CALENDARS.AD.parts(day).y;
  const solstice = (k) => [year - 1, year].map((y) => dayOf(seasons(y)[k].at)).findLast((at) => at <= day);
  const [summer, winter] = [solstice(1), solstice(3)];
  $("np-length").replaceChildren(list([
    ["Sunrise to sunset", length(now, true)],
    ["Change", than(day - 1, "the day before")],
    ["Solstices", than(winter, `on the shortest day, ${longAD(winter)}`)],
    ["", than(summer, `on the longest day, ${longAD(summer)}`)],
  ]));
}

/* ---- the month ---- */
let table = "sun";
/** When the moon is highest on a day, or null: about once a month it is not. */
function highest(at) {
  let way = moon(midnight(at));
  if (way.highest < midnight(at)) way = moon(way.set + MINUTE);
  return way.highest < midnight(at + 1) ? way.highest : null;
}
let drawnMonth = "";
function drawMonthTable() {
  const { y, m, d } = BS.parts(day);
  const key = `${y}-${m}-${table}-${today()}`;
  document.querySelectorAll("[data-table]").forEach((x) => x.setAttribute("aria-pressed", x.dataset.table === table));
  const box = $("np-month-table");
  if (drawnMonth !== key) {
    drawnMonth = key;
    $("np-month-title").textContent = `The ${table} in ${MONTHS[m - 1][0]} ${y}`;
    const first = BS.serial(y, m, 1);
    const cell = (...x) => el("td", {}, ...x);
    const time = (at) => (at ? clock(at) : "–");
    const turned = (at, body) => (at ? cell(clock(at), " ", el("small", {}, `${Math.round(sky(at)[body].azimuth)}° ${wind(sky(at)[body].azimuth)}`)) : cell("–"));
    const rows = Array.from({ length: BS.len(y, m) }, (_, i) => {
      const at = first + i;
      const open = el("button", { type: "button", ariaLabel: `Open ${bothDates(at)}` }, el("b", { lang: "ne" }, nepali.n(i + 1)), ` ${WEEKDAYS[weekday(at)].slice(0, 3)}`, el("small", {}, short(longAD(at))));
      open.addEventListener("click", () => goTo(at));
      const head = el("th", { scope: "row" }, open);
      let cells;
      if (table === "sun") {
        const x = sunDay(at);
        const change = daylight(at) - daylight(at - 1);
        const noon = sky(x.noon).sun;
        cells = [turned(x.sunrise, "sun"), turned(x.sunset, "sun"), cell(length(daylight(at), true)), cell(Math.abs(change) < 500 ? "0 s" : `${change < 0 ? "−" : "+"}${length(change, true)}`), cell(`${time(x.astronomicalDawn)} – ${time(x.astronomicalDusk)}`), cell(`${time(x.nauticalDawn)} – ${time(x.nauticalDusk)}`), cell(`${time(x.civilDawn)} – ${time(x.civilDusk)}`), cell(time(x.noon), " ", el("small", {}, `${noon.altitude.toFixed(1)}°`)), cell((noon.distance / 1e6).toFixed(3))];
      } else {
        const x = panchang(at);
        const top = highest(at);
        const there = moon(top ?? midnight(at) + DAY / 2);
        cells = [turned(x.moonrise, "moon"), turned(x.moonset, "moon"), cell(time(top), " ", el("small", {}, top ? `${there.altitude.toFixed(1)}°` : "")), cell(Math.round(there.distance).toLocaleString("en")), cell(`${there.lit.toFixed(1)}%`), cell(x.moonPhase.name, " ", el("span", { lang: "ne" }, x.moonPhase.nameNp))];
      }
      return el("tr", { className: [weekday(at) % 6 ? "" : "off", at === today() && "today"].filter(Boolean).join(" ") }, head, ...cells);
    });
    const heads = table === "sun" ? ["Day", "Sunrise", "Sunset", "Day length", "Change", "Astronomical twilight", "Nautical twilight", "Civil twilight", "Sun highest", "Million km"] : ["Day", "Moonrise", "Moonset", "Moon highest", "Distance, km", "Lit", "Phase"];
    box.replaceChildren(el("table", {}, el("thead", {}, el("tr", {}, ...heads.map((x) => el("th", { scope: "col" }, x)))), el("tbody", {}, ...rows)));
  }
  box.querySelectorAll("tbody tr").forEach((row, i) => row.classList.toggle("now", i + 1 === d));
}

/* ---- the year ---- */
let graph = "times";
const HIGH = 340;
const drawYearGraph = chart($("np-year-graph"), (width) => {
  const { y } = BS.parts(day);
  const first = BS.serial(y, 1, 1);
  const end = BS.serial(y, 12, BS.len(y, 12));
  const days = Array.from({ length: end - first + 1 }, (_, i) => first + i);
  const left = 44;
  const x = (at) => left + ((at - first) / (end - first)) * (width - left);
  const [low, high] = graph === "times" ? [0, 24] : [10, 14];
  const yAt = (hours) => 8 + ((high - hours) / (high - low)) * (HIGH - 36);
  const hours = (moment, at) => (moment - midnight(at)) / HOUR;
  const line = (value) => days.map((at) => `${x(at).toFixed(1)} ${yAt(value(at)).toFixed(1)}`);
  const svg = shape("svg", { viewBox: `0 0 ${width} ${HIGH}`, width, height: HIGH, "aria-hidden": "true" });
  const last = HIGH - 28;
  if (graph === "times") {
    svg.append(shape("rect", { class: "light-0", x: left, y: 8, width: width - left, height: last - 8 }));
    [["astronomicalDawn", "astronomicalDusk"], ["nauticalDawn", "nauticalDusk"], ["civilDawn", "civilDusk"], ["sunrise", "sunset"]].forEach(([a, b], i) =>
      svg.append(shape("path", { class: `light-${i + 1}`, d: `M${[...line((at) => hours(sunDay(at)[a], at)), ...line((at) => hours(sunDay(at)[b], at)).reverse()].join("L")}Z` })),
    );
    for (let h = 0; h <= 24; h += 4) svg.append(shape("path", { class: "grid", d: `M${left} ${yAt(h)}H${width}` }), shape("text", { x: left - 6, y: Math.max(14, yAt(h) + 4), "text-anchor": "end" }, hourName(h)));
    svg.append(shape("path", { class: "sun", d: `M${line((at) => hours(sunDay(at).noon, at)).join("L")}` }));
    const name = (text, at, h) => svg.append(shape("text", { class: "name", x: x(at), y: yAt(h), "text-anchor": "middle" }, text));
    const middle = first + 180;
    name("Sun highest", middle, 12.7);
    name("Sunrise", middle, 7);
    name("Sunset", middle, 16.5);
    name("Night", middle, 1.6);
    name("Night", middle, 21.6);
  } else {
    svg.append(shape("rect", { class: "light-0", x: left, y: 8, width: width - left, height: last - 8 }));
    svg.append(shape("path", { class: "light-4", d: `M${line((at) => daylight(at) / HOUR).join("L")}L${width} ${last}L${left} ${last}Z` }));
    for (let h = low; h <= high; h++) svg.append(shape("path", { class: "grid", d: `M${left} ${yAt(h)}H${width}` }), shape("text", { x: left - 6, y: Math.max(14, yAt(h) + 4), "text-anchor": "end" }, `${h} h`));
    svg.append(shape("path", { class: "sun", d: `M${line((at) => daylight(at) / HOUR).join("L")}` }));
  }
  MONTHS.forEach(([name], i) => {
    if (width < 620 && i % 3) return;
    svg.append(shape("text", { class: "hour", x: x(BS.serial(y, i + 1, 1)) + 2, y: HIGH - 8 }, width < 1100 ? name.slice(0, 3) : name));
  });
  const mark = shape("path", { class: "cursor", d: `M${x(day)} 8V${last}` });
  const over = shape("path", { class: "cursor", d: `M0 8V${last}`, visibility: "hidden" });
  svg.append(mark, over);
  const says = el("div", { className: "np-graph-says" }, ...["Day", "Sunrise", "Sunset", "Length"].map((name) => el("span", {}, `${name} `, el("b"))));
  const tell = (at) => {
    const { sunrise, sunset } = sunDay(at);
    const texts = [bothDates(at), clock(sunrise), clock(sunset), length(daylight(at))];
    says.querySelectorAll("b").forEach((node, i) => put(node, texts[i]));
  };
  tell(day);
  const plot = el("div", { className: "np-plot" }, svg);
  const under = (e) => Math.max(first, Math.min(end, first + Math.round(((e.clientX - plot.getBoundingClientRect().left - left) / (width - left)) * (end - first))));
  plot.addEventListener("pointermove", (e) => {
    over.setAttribute("visibility", "visible");
    over.setAttribute("transform", `translate(${x(under(e))} 0)`);
    tell(under(e));
  });
  plot.addEventListener("pointerleave", () => {
    over.setAttribute("visibility", "hidden");
    tell(day);
  });
  plot.addEventListener("click", (e) => choose(under(e)));
  $("np-year-graph").replaceChildren(says, plot);
});

let drawnYear = 0;
function drawYear() {
  const { y } = BS.parts(day);
  $("np-year-title").textContent = `The sun through ${y}`;
  document.querySelectorAll("[data-graph]").forEach((x) => x.setAttribute("aria-pressed", x.dataset.graph === graph));
  drawYearGraph();
  if (drawnYear === y) return;
  drawnYear = y;
  const first = BS.serial(y, 1, 1);
  const end = BS.serial(y, 12, BS.len(y, 12));
  const ad = CALENDARS.AD.parts(first).y;
  const turns = [...seasons(ad), ...seasons(ad + 1)].filter((x) => dayOf(x.at) >= first && dayOf(x.at) <= end);
  $("np-seasons").replaceChildren(list(turns.map((x) => [x.name, `${clock(x.at)}, ${longAD(dayOf(x.at))} `, el("small", {}, short(longBS(dayOf(x.at))))])));
  const days = Array.from({ length: end - first + 1 }, (_, i) => first + i);
  const most = (value, sign) => days.reduce((a, b) => (sign * value(b) > sign * value(a) ? b : a));
  const on = (name) => (at) => sunDay(at)[name] - midnight(at);
  const rows = [["Longest day", most(daylight, 1), daylight], ["Shortest day", most(daylight, -1), daylight], ["Earliest sunrise", most(on("sunrise"), -1), "sunrise"], ["Latest sunrise", most(on("sunrise"), 1), "sunrise"], ["Earliest sunset", most(on("sunset"), -1), "sunset"], ["Latest sunset", most(on("sunset"), 1), "sunset"]];
  $("np-extremes").replaceChildren(list(rows.map(([name, at, what]) => [name, `${what === daylight ? length(daylight(at)) : clock(sunDay(at)[what])}, ${longAD(at)} `, el("small", {}, short(longBS(at)))])));
}

/* ---- choosing ---- */
const picker = new NepaliDatePicker($("np-date"), { mode: "BS", showFiscalQuarter: false, onChange: () => picker.value !== null && picker.value !== day && choose(picker.value) });

/** What changes with each moment. */
function drawMoment() {
  put($("np-moment"), live ? "now" : `on ${longBS(day)}, ${longAD(day)}, at ${clock(moment)}`);
  drawSun();
  drawMoon($("np-luna"), moment, moonPhase(moon(moment).elongation), live);
  drawMap(moment);
  moveDay();
  drawBar();
}
/** What changes with the day. */
function drawDay() {
  if (picker.value !== day) picker.setValue(iso(day, "BS"));
  $("np-day-title").textContent = day === today() ? "The sky today" : `The sky on ${longBS(day)}`;
  drawDayGraph();
  drawLight();
  drawMonthTable();
  drawYear();
}
function show(next, isLive = false) {
  const on = dayOf(next);
  if (!isOfficial(on)) return stop();
  moment = next;
  live = isLive;
  if (on !== day) {
    day = on;
    keepDay(day);
    drawDay();
  }
  drawMoment();
}
/** Another day at the same time. */
function choose(next) {
  if (!isOfficial(next)) return;
  stop();
  if (next === today() && live) return show(Date.now(), true);
  show(midnight(next) + (moment - midnight(day)));
}
function goTo(next) {
  choose(next);
  $("np-day-title").scrollIntoView();
}
function backToNow() {
  stop();
  show(Date.now(), true);
}

/* ---- letting the time run ---- */
const SPEEDS = [["10 minutes a second", 10 * MINUTE], ["1 hour a second", HOUR], ["10 days a second", DAY]];
let running = 0; // 1 forward, -1 back
let frame = 0;
const speed = el("select", { ariaLabel: "Speed" }, ...SPEEDS.map(([name], i) => el("option", { value: i }, name)));
const time = el("input", { type: "range", min: 0, max: 1439, step: 1, ariaLabel: "Time of the day" });
const said = el("output");
const act = (text, work) => {
  const node = el("button", { type: "button" }, text);
  node.addEventListener("click", work);
  return node;
};
const nowButton = act("Now", backToNow);
const back = act("Back", () => run(-1));
const forward = act("Play", () => run(1));
time.addEventListener("input", () => {
  stop();
  show(midnight(day) + time.value * MINUTE);
});
$("np-map").append(el("div", { className: "np-map-time" }, nowButton, back, forward, speed, time, said));
function drawBar() {
  nowButton.setAttribute("aria-pressed", live);
  put(back, running < 0 ? "Pause" : "Back");
  put(forward, running > 0 ? "Pause" : "Play");
  time.value = Math.round((moment - midnight(day)) / MINUTE);
  time.setAttribute("aria-valuetext", clock(moment));
  put(said, `${short(longBS(day))}, ${clock(moment)}`);
}
function stop() {
  if (!running) return;
  cancelAnimationFrame(frame);
  running = 0;
  drawBar();
}
function run(way) {
  if (running === way) return stop();
  stop();
  running = way;
  let last = performance.now();
  const step = (now) => {
    const passed = Math.min(200, now - last);
    const by = SPEEDS[speed.value][1];
    frame = requestAnimationFrame(step);
    if (by === DAY) {
      // a day further at the same time, so that one sees the moon and the planets move among the stars
      if (now - last < 100) return;
      last = now;
      return show(moment + way * DAY);
    }
    last = now;
    show(moment + (way * by * passed) / 1000);
  };
  frame = requestAnimationFrame(step);
  drawBar();
}

document.querySelectorAll("[data-go]").forEach((x) => x.addEventListener("click", () => choose(day + Number(x.dataset.go))));
$("np-now").addEventListener("click", backToNow);
document.querySelectorAll("[data-table]").forEach((x) => x.addEventListener("click", () => {
  table = x.dataset.table;
  drawMonthTable();
}));
document.querySelectorAll("[data-graph]").forEach((x) => x.addEventListener("click", () => {
  graph = x.dataset.graph;
  drawYear();
}));

const asked = new URLSearchParams(location.search).get("date");
const start = (asked ? toSerial(asked, "BS") : null) ?? chosenDay();
if (start !== day) {
  day = start;
  moment = midnight(day) + (moment - midnight(today()));
  live = false;
}
drawDay();
drawMoment();
setInterval(() => live && !document.hidden && show(Date.now(), true), 1000);
document.addEventListener("visibilitychange", () => !document.hidden && live && show(Date.now(), true));
