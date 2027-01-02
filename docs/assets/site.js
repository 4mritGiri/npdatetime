/** Every page: the design, light or dark for the pickers, the search window and the filter of the changelog. */

import { copyText } from "./code.js";

const root = document.documentElement;
const q = (selector, from = document) => from.querySelector(selector);
const all = (selector, from = document) => [...from.querySelectorAll(selector)];
const dark = () => document.body.dataset.mdColorScheme === "slate";

/* ---- light and dark: the pickers follow the switch of the page ---- */
const followTheme = () => (root.dataset.theme = dark() ? "dark" : "light");
followTheme();
new MutationObserver(followTheme).observe(document.body, { attributes: true, attributeFilter: ["data-md-color-scheme"] });
/** "(prefers-color-scheme)" is the setting of the system, and with ": dark" or ": light" one of the two. */
const setTheme = (media) => q(`[name=__palette][data-md-color-media="${media}"]`)?.click();

/* ---- the top bar is glass over a scrolled page ---- */
const glass = () => q(".np-top").classList.toggle("np-glass", scrollY > 4);
glass();
addEventListener("scroll", glass, { passive: true });

/* ---- today in BS, in the logo and on the tab ---- */
const [pageName] = document.title.split(" - ");
// Search engines keep the title of the page, not the date on which they came by.
const isCrawler = /bot|crawl|spider/i.test(navigator.userAgent);

async function showToday() {
  const { SHORT, longBS, nepali, today, weekday } = await import("./calendar.js");
  const { dayOf, partAt } = await import("./panchang.js");
  const { CALENDARS } = await import("../picker.js");
  const day = today();
  const now = Date.now();
  // From the day before, because the tithi of the early morning began before this sunrise.
  const [tithi] = partAt("tithi", now, dayOf(now) - 1);
  const date = `${longBS(day, CALENDARS.BS, 1)} ${SHORT[weekday(day)]}बार, ${tithi.nameNp}`;
  // The browser shows the title when someone points at the tab. It has little room, so the date is first on the home page.
  if (!isCrawler) document.title = pageName === "npdatetime" ? `${date} - npdatetime` : `${pageName} - ${date}`;

  const number = nepali.n(CALENDARS.BS.parts(day).d);
  const logo = q(".np-today");
  const text = q("text", logo);
  if (text.textContent === number) return;
  text.textContent = number;
  logo.parentElement.title = `Today is ${nepali.long(day, "BS")}`;
  q(".md-nav__title .md-logo")?.replaceChildren(logo.cloneNode(true)); // the menu on a phone

  // The tab icon is too small for the circle. It is drawn, because an SVG icon cannot use the fonts of the page.
  const family = getComputedStyle(text).fontFamily;
  await document.fonts.load(`700 46px ${family}`, number).catch(() => {});
  const canvas = Object.assign(document.createElement("canvas"), { width: 64, height: 64 });
  const c = canvas.getContext("2d");
  c.roundRect(0, 0, 64, 64, 10);
  c.clip();
  c.fillStyle = "#fdfcf8";
  c.fillRect(0, 0, 64, 64);
  c.fillStyle = "#b8141f";
  c.fillRect(0, 0, 64, 14);
  c.fillStyle = "#1c2327";
  c.font = `700 46px ${family}`;
  c.textAlign = "center";
  const box = c.measureText(number);
  c.fillText(number, 32, 39 + (box.actualBoundingBoxAscent - box.actualBoundingBoxDescent) / 2, 62);
  const icon = q("link[rel=icon]");
  icon.type = "image/png";
  icon.href = canvas.toDataURL();
}

showToday();
setInterval(showToday, 60000); // also in a tab behind others: a new tithi, and a new day after midnight
document.addEventListener("visibilitychange", () => document.hidden || showToday()); // timers can sleep in a hidden tab

/* ---- design ---- */
const menu = q(".np-design");
const designs = all("[data-np-design]");

function showDesign() {
  designs.forEach((button) => button.setAttribute("aria-pressed", button.dataset.npDesign === root.dataset.design));
  if (root.dataset.design === "night") import("./bar.js").then(({ drawBar }) => drawBar(q("#np-bar")));
}

function setDesign(name) {
  const before = window.npDesign(root.dataset.design);
  window.npDesign(name);

  try {
    localStorage.setItem("np-design", name);
  } catch {
    // not kept, for example in a private window
  }

  // Night Desk is a dark design. It can be made light afterwards. The others follow the system again.
  if (name !== before && name === "night" && !dark()) setTheme("(prefers-color-scheme: dark)");
  if (name !== before && before === "night" && dark()) setTheme("(prefers-color-scheme)");
  showDesign();
}

designs.forEach((button) => button.addEventListener("click", () => setDesign(button.dataset.npDesign)));
document.addEventListener("click", (e) => menu.open && !menu.contains(e.target) && (menu.open = false));

menu.addEventListener("keydown", (e) => {
  if (e.key !== "Escape") return;
  menu.open = false;
  q("summary", menu).focus();
});

showDesign();

/* ---- search: Ctrl+K or Cmd+K, with commands above the results ---- */
const toggle = q("#__search");
const query = q(".md-search__input");
const output = q(".md-search__output");
const commands = Object.assign(document.createElement("div"), { className: "np-commands" });
output.prepend(commands);
query.placeholder = "Search, or type a command";
if (/Mac|iPhone|iPad/.test(navigator.platform)) q(".np-find kbd").textContent = "⌘ K";

const openSearch = (open) => {
  if (toggle.checked !== open) toggle.click();
  if (open) query.focus();
};

const LIST = [
  ...all(".np-pages a").map((a) => [a.textContent, "Page", () => (location.href = a.href)]),
  ...designs.map((b) => [`${q("b", b).textContent} design`, "Design", () => setDesign(b.dataset.npDesign)]),
  ["Dark mode", "Colours", () => setTheme("(prefers-color-scheme: dark)")],
  ["Light mode", "Colours", () => setTheme("(prefers-color-scheme: light)")],
  ["Light or dark like the system", "Colours", () => setTheme("(prefers-color-scheme)")],
  ["GitHub repository", "Link", () => (location.href = q(".md-source").href)],
];

function drawCommands() {
  const words = query.value.trim().toLowerCase();
  const found = LIST.filter(([name, kind]) => `${name} ${kind}`.toLowerCase().includes(words));

  commands.replaceChildren(
    ...found.slice(0, words ? 4 : LIST.length).map(([name, kind, run]) => {
      const button = Object.assign(document.createElement("button"), { type: "button", textContent: name });
      button.append(Object.assign(document.createElement("small"), { textContent: kind }));

      button.addEventListener("click", () => {
        openSearch(false);
        run();
      });

      return button;
    }),
  );
}

query.addEventListener("input", drawCommands);
query.form.addEventListener("reset", () => setTimeout(drawCommands));
drawCommands();
q("[data-np-search]").addEventListener("click", () => openSearch(true));

// Before Material's own keys, which do not know the commands.
window.addEventListener(
  "keydown",
  (e) => {
    const stop = () => {
      e.preventDefault();
      e.stopImmediatePropagation();
    };

    if ((e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && e.key.toLowerCase() === "k") {
      stop();
      openSearch(!toggle.checked);
    } else if (toggle.checked && ["ArrowDown", "ArrowUp"].includes(e.key)) {
      stop();
      const stops = [query, ...all("button", commands), ...all(".md-search-result__item a, .md-search-result__item summary").filter((x) => x.offsetParent)];
      const at = stops.indexOf(document.activeElement);
      stops[(at + (e.key === "ArrowDown" ? 1 : -1) + stops.length) % stops.length].focus();
    } else if (toggle.checked && e.key === "Enter" && document.activeElement === query && commands.firstChild) {
      const exact = query.value.trim().length > 1 && commands.firstChild.textContent.toLowerCase().startsWith(query.value.trim().toLowerCase());
      if (!exact) return; // the first page found
      stop();
      commands.firstChild.click();
    }
  },
  true,
);

/* ---- code ---- */
document.addEventListener("click", (e) => {
  const button = e.target.closest?.(".np-copy");
  if (button) copyText(button.closest(".np-window").querySelector("code").textContent, button);
});

/* ---- changelog ---- */
const releases = all(".np-release");

if (releases.length) {
  const box = Object.assign(document.createElement("div"), { className: "np-kinds", role: "group", ariaLabel: "Kind of change" });

  const show = (kind) => {
    all("button", box).forEach((b) => b.setAttribute("aria-pressed", b.textContent === kind));

    for (const release of releases) {
      const changes = all(".np-change", release);
      changes.forEach((x) => (x.hidden = kind !== "All" && x.dataset.kind !== kind));
      release.hidden = kind !== "All" && changes.every((x) => x.hidden);
    }
  };

  for (const kind of ["All", "Added", "Changed", "Fixed"]) {
    const button = Object.assign(document.createElement("button"), { type: "button", textContent: kind });
    button.addEventListener("click", () => show(kind));
    box.append(button);
  }

  q(".np-releases").before(box);
  show("All");
}

/* ---- playground: the picker as it looks in other pages ---- */
const tools = q(".np-play #field .tools");

if (tools) {
  const box = Object.assign(document.createElement("input"), { type: "checkbox" });
  const label = document.createElement("label");
  label.append(box, " The picker's own colours, as in your page");
  box.addEventListener("change", () => q(".np-play").classList.toggle("np-own", box.checked));
  tools.append(label);
}
