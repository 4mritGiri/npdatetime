/** Shared by the home page and the converter: a month drawn like a Nepali wall calendar. */
import { CALENDARS, FIRST, LAST, createText } from "../picker.js";
import { tithi } from "./tithi.js";

export const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
export const weekday = (day) => (((day + 4) % 7) + 7) % 7;
const SHORT = ["आइत", "सोम", "मंगल", "बुध", "बिही", "शुक्र", "शनि"];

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

/** The sheet on the wall is turned up over the wire, and the next one is under it. */
function turnSheet(box, old) {
  if (!old || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  box.querySelector(".np-turning")?.remove();
  old.classList.add("np-turning");
  old.inert = true;
  old.setAttribute("aria-hidden", "true");
  old.addEventListener("animationend", () => old.remove());
  box.append(old);
}

/** Draw the BS month of `day` into `box`. `pick(day)` is called for another day. */
export function drawMonth(box, day, today, pick) {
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
      box.querySelector(`[aria-label="${label}"]`)?.focus();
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
      const button = el(
        "button",
        { type: "button", tabIndex: at === day ? 0 : -1, ariaLabel: `${english.long(at, "BS")}, ${english.long(at, "AD")}` },
        el("b", { lang: "ne" }, nepali.n(k + 1)),
        el("i", { lang: "ne" }, tithi(ad.y, ad.m, ad.d).ne),
        el("small", {}, ad.d === 1 ? english.shortMonth("AD", ad.m) : String(ad.d)),
      );
      button.dataset.day = at;
      button.className = [at === day && "chosen", at === today && "today", [0, 6].includes(weekday(at)) && "off"].filter(Boolean).join(" ");
      if (at === day) button.setAttribute("aria-current", "date");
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
  const month = `${y}-${m}`;
  const old = box.dataset.month && box.dataset.month !== month ? box.querySelector(".np-paper:not(.np-turning)") : null;
  box.dataset.month = month;
  box.replaceChildren(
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
    el("div", { className: "np-wire", ariaHidden: "true" }),
  );
  turnSheet(box, old);
  if (hadFocus) box.querySelector(".chosen").focus({ preventScroll: true });
}

/** The pickers and the page use one theme switch. */
export function followTheme() {
  const sync = () => {
    document.documentElement.dataset.theme = document.body.dataset.mdColorScheme === "slate" ? "dark" : "light";
  };
  sync();
  new MutationObserver(sync).observe(document.body, { attributes: true, attributeFilter: ["data-md-color-scheme"] });
}

export async function copyText(text, button) {
  const words = button.textContent;
  try {
    await navigator.clipboard.writeText(text);
    button.textContent = "Copied";
  } catch {
    button.textContent = "Not allowed";
  }
  setTimeout(() => (button.textContent = words), 1500);
}
