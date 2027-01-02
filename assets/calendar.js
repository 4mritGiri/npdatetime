/** Shared by the home page, the converter and the patro: a month drawn like a Nepali wall calendar. */
import { CALENDARS, FIRST, LAST, createText } from "../picker.js";
import { tithi } from "./tithi.js";

export const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
export const weekday = (day) => (((day + 4) % 7) + 7) % 7;
export const SHORT = ["आइत", "सोम", "मंगल", "बुध", "बिही", "शुक्र", "शनि"];

export const english = createText({ language: "en", today: FIRST });
export const nepali = createText({ language: "np", today: FIRST });

/** An element with properties and children. Text is never read as HTML. */
export function el(tag, properties = {}, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(properties)) {
    if (key in node) node[key] = value;
    else node.setAttribute(key, value);
  }
  node.append(...children);
  return node;
}

/** "Dec 2026 – Jan 2027" for a BS month. */
function months(first, last) {
  const [a, b] = [first, last].map((day) => english.long(day, "AD").split(/[ ,]+/));
  if (a[0] === b[0]) return `${b[0]} ${b[2]}`;
  return `${a[0]}${a[2] === b[2] ? "" : ` ${a[2]}`} – ${b[0]} ${b[2]}`;
}

/* ---- the chosen day, the same on every page of this visit ---- */
const KEY = "np-day";

/** Today, by the clock of the device. */
export function today() {
  const now = new Date();
  return Math.round(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 86400000);
}
export function chosenDay() {
  let kept = null;
  try {
    kept = sessionStorage.getItem(KEY);
  } catch {
    // no storage: today
  }
  const day = kept === null ? today() : Number(kept);
  return Number.isInteger(day) ? Math.max(FIRST, Math.min(LAST, day)) : today();
}
export function keepDay(day) {
  try {
    sessionStorage.setItem(KEY, day);
  } catch {
    // only this page knows it
  }
  document.dispatchEvent(new CustomEvent(KEY));
}

const SVG = "http://www.w3.org/2000/svg";
function svg(className, viewBox, ...parts) {
  const node = document.createElementNS(SVG, "svg");
  node.setAttribute("class", className);
  node.setAttribute("viewBox", viewBox);
  node.setAttribute("aria-hidden", "true");
  for (const [tag, attributes] of parts) {
    const part = document.createElementNS(SVG, tag);
    for (const [name, value] of Object.entries(attributes)) part.setAttribute(name, value);
    node.append(part);
  }
  return node;
}
/** A circle drawn by hand, in one stroke that ends past its start. */
const ring = (draw) => svg(`np-ring${draw ? " draw" : ""}`, "0 0 88 68", ["path", { pathLength: 1, d: "M58 7C34-2 8 10 5 32c-3 24 22 34 46 31 24-3 36-18 32-37C79 8 54 2 30 9" }]);

function wall() {
  const hang = svg("np-hang", "0 0 180 40", ["path", { d: "M30 40 90 9l60 31", fill: "none", stroke: "var(--np-thread, var(--np-nail))", "stroke-width": 3 }], ["circle", { cx: 90, cy: 9, r: 6.5, fill: "var(--np-nail)" }], ["circle", { cx: 88, cy: 7, r: 2.2, fill: "#fff9" }]);
  hang.setAttribute("width", 180);
  const wire = el("div", { className: "np-wire", ariaHidden: "true" }, ...Array.from({ length: 21 }, () => el("i")));
  return [hang, el("div", { className: "np-pad" }), wire];
}

/** Turn from the old sheet to the new one: up over the wire, or back down from it. */
function turnSheet(pad, old, leaf, forward) {
  pad.querySelectorAll(".np-moving").forEach((x) => x.remove());
  pad.classList.remove("np-shade");
  if (!old || matchMedia("(prefers-reduced-motion: reduce)").matches) {
    pad.replaceChildren(leaf);
    return;
  }
  old.inert = true;
  old.setAttribute("aria-hidden", "true");
  if (forward) {
    old.classList.add("np-moving", "np-up");
    old.addEventListener("animationend", (e) => e.target === old && old.remove());
    pad.replaceChildren(leaf, old);
    void pad.offsetWidth; // start the shadow again
    pad.classList.add("np-shade");
  } else {
    old.classList.add("np-moving");
    old.style.zIndex = 1;
    leaf.classList.add("np-down");
    leaf.addEventListener("animationend", (e) => {
      if (e.target !== leaf) return;
      leaf.classList.remove("np-down");
      old.remove();
    });
    pad.replaceChildren(old, leaf);
  }
}

/**
 * Draw the BS month of `day` into `box`. `pick(day)` is called for another day.
 * `events(day)` gives what the patro prints on a day: [{ en, ne, holiday }].
 */
export function drawMonth(box, day, today, pick, events = () => []) {
  const BS = CALENDARS.BS;
  const { y, m, d } = BS.parts(day);
  const length = BS.len(y, m);
  const first = BS.serial(y, m, 1);
  const hadFocus = box.querySelector("table")?.contains(document.activeElement);

  const step = (n, label, sign) => {
    const k = y * 12 + m - 1 + n;
    const [year, month] = [Math.floor(k / 12), (k % 12) + 1];
    const button = el("button", { type: "button", className: "np-turn", ariaLabel: label }, sign);
    button.disabled = year < BS.min || year > BS.max;
    button.addEventListener("click", () => {
      pick(BS.serial(year, month, Math.min(d, BS.len(year, month))));
      box.querySelector(`.np-leaf:not(.np-moving) [aria-label="${label}"]`)?.focus();
    });
    return button;
  };

  const rows = [];
  for (let i = -weekday(first); i < length; i += 7) {
    const row = el("tr");
    for (let k = i; k < i + 7; k++) {
      const at = first + k;
      if (k < 0 || k >= length) {
        // the neighbouring month, in pale print
        const pale = at >= FIRST && at <= LAST ? nepali.n(BS.parts(at).d) : "";
        row.append(el("td", {}, el("span", { className: "np-pale", lang: "ne", ariaHidden: "true" }, pale)));
        continue;
      }
      const ad = CALENDARS.AD.parts(at);
      const moon = tithi(ad.y, ad.m, ad.d);
      const printed = events(at);
      const button = el(
        "button",
        { type: "button", tabIndex: at === day ? 0 : -1, ariaLabel: [english.long(at, "BS"), english.long(at, "AD"), ...printed.map((x) => x.en)].join(", ") },
        el("b", { lang: "ne" }, nepali.n(k + 1)),
        ...printed.map((x) => el("em", { lang: "ne", className: x.holiday ? "holiday" : "" }, x.ne)),
        el("i", { lang: "ne", className: { Purnima: "full", Aunsi: "new" }[moon.en] || "" }, moon.ne),
        el("small", {}, ad.d === 1 ? english.shortMonth("AD", ad.m) : String(ad.d)),
      );
      button.dataset.day = at;
      button.className = [at === day && "chosen", at === today && "today", ([0, 6].includes(weekday(at)) || printed.some((x) => x.holiday)) && "off"].filter(Boolean).join(" ");
      if (at === day) {
        button.setAttribute("aria-current", "date");
        button.append(ring(Number(box.dataset.day) !== day));
      }
      row.append(el("td", {}, button));
    }
    rows.push(row);
  }
  const table = el(
    "table",
    { ariaLabel: english.long(day, "BS").replace(/ \d+,/, "") },
    el("thead", {}, el("tr", {}, ...SHORT.map((name, i) => el("th", { scope: "col", abbr: WEEKDAYS[i], lang: "ne", className: i % 6 ? "" : "off" }, name, el("small", { lang: "en", ariaHidden: "true" }, WEEKDAYS[i].slice(0, 3)))))),
    el("tbody", {}, ...rows),
  );
  table.addEventListener("click", (e) => {
    const button = e.target.closest("[data-day]");
    if (button) pick(Number(button.dataset.day));
  });
  table.addEventListener("keydown", (e) => {
    const move = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key];
    if (!move) return;
    e.preventDefault();
    pick(Math.max(FIRST, Math.min(LAST, day + move)));
  });

  const [name, , year] = nepali.long(day, "BS").split(/[ ,]+/);
  const curl = el("button", { type: "button", className: "np-curl", title: "Next month", tabIndex: -1, ariaHidden: "true" });
  curl.addEventListener("click", () => box.querySelector('.np-leaf:not(.np-moving) [aria-label="Next month"]').click());
  const leaf = el(
    "div",
    { className: "np-leaf" },
    el(
      "div",
      { className: "np-paper" },
      el(
        "div",
        { className: "np-month-head" },
        step(-1, "Previous month", "‹"),
        el("strong", { lang: "ne" }, name),
        el("div", {}, el("b", { lang: "ne" }, year), el("span", {}, months(first, first + length - 1))),
        step(1, "Next month", "›"),
      ),
      table,
    ),
    curl,
  );
  if (!box.querySelector(".np-pad")) box.replaceChildren(...wall());
  const pad = box.querySelector(".np-pad");
  const month = y * 12 + m;
  const before = Number(box.dataset.month) || month;
  const old = before === month ? null : [...pad.children].find((x) => !x.classList.contains("np-moving"));
  box.dataset.month = month;
  if (before === month && pad.querySelector(".np-up")) pad.firstChild.replaceWith(leaf); // the old sheet is still turning
  else turnSheet(pad, old, leaf, month > before);
  box.dataset.day = day;
  if (hadFocus) leaf.querySelector(".chosen").focus({ preventScroll: true });
}
