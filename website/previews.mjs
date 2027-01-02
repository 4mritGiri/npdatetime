/**
 * The pictures and texts that WhatsApp, Facebook, Slack and others show for a link. Run after `mkdocs build`:
 *   make previews
 * The version of playwright-core is fixed there and in docs.yml: another browser would write all pictures anew.
 *
 * They read a page without running it, and GitHub Pages sends the same file whatever follows the "?". So each day of
 * this and the next BS year gets a small page of its own, patro/2083-09-18, which opens the patro on that day. The last
 * year stays for the first three months. hasPage() in docs/assets/patro.js knows the same days.
 * The home page and the patro itself show today, so the site is built again each night.
 */

import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { extname, join, resolve } from "node:path";
import { chromium } from "playwright-core";

const SITE = resolve(process.env.SITE || "site");
const URL_OF_SITE = "https://4mritgiri.github.io/npdatetime/";
const TYPES = { ".js": "text/javascript", ".css": "text/css", ".wasm": "application/wasm", ".webp": "image/webp", ".svg": "image/svg+xml" };

const PAGE = `<!doctype html><html lang="en" data-design="lokta"><meta charset="utf-8">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Mukta:wght@400;500;700;800&family=Eczar:wght@500;600;700;800&family=Alegreya+Sans:wght@400;500;700;800">
<link rel="stylesheet" href="/assets/themes.css"><link rel="stylesheet" href="/assets/site.css">
<style>
  html, body { margin: 0; width: 1200px; height: 630px; overflow: hidden; }
  body { display: grid; grid-template-columns: 640px minmax(0, 1fr); gap: 44px; padding: 0 44px 0 36px; box-sizing: border-box; align-items: center;
    font-size: 27px; line-height: 1.35; color: #1c2327; background: linear-gradient(#efe5cfb0, #efe5cfb0), url(/assets/lokta.webp); font-family: "Alegreya Sans", Mukta, sans-serif; }
  #month { max-width: none; margin: 0; } .np-turn, .np-curl { visibility: hidden; }
  button { padding: 0; border: 0; background: none; } #month .today { background: #ffe79070; }
  #month table { height: 440px; } #month.six td b { font-size: 5.4cqi; } #month.six .np-ring { width: 10.1cqi; height: 7.5cqi; top: 36%; }
  #month .np-month-head strong { font-size: 11cqi; }
  p { margin: 0; } .day { font: 800 104px/1.1 Eczar, Mukta; color: #a3231d; white-space: nowrap; }
  .year { font: 700 42px/1.3 Eczar, Mukta; } .ad { margin-top: 14px; font-size: 38px; font-weight: 700; }
  .more { color: #4c4a42; } .feast { margin-top: 14px; font: 700 32px/1.3 Mukta; color: #24437c; } .feast.holiday { color: #b8141f; }
  .site { margin-top: 30px; padding-top: 14px; border-top: 2px solid #0003; font-size: 24px; color: #4c4a42; }
</style>
<body><div class="np-month" id="month"></div><div id="about"></div>
<script type="module">
  import { CALENDARS } from "/picker.js";
  import { SHORT, WEEKDAYS, drawMonth, el, longAD, longBS, nepali, weekday } from "/assets/calendar.js";
  import { clock, dayOf, events, panchang } from "/assets/panchang.js";
  const BS = CALENDARS.BS;
  const two = (x) => String(x).padStart(2, "0");
  const fit = (node, size) => { for (node.style.fontSize = size + "px"; node.scrollWidth > node.clientWidth; ) node.style.fontSize = --size + "px"; };

  /** Every day that gets a page, with the texts of its link. */
  window.days = (today) => {
    const out = [];
    for (let at = BS.serial(BS.parts(today - 90).y, 1, 1); at < BS.serial(BS.parts(today).y + 2, 1, 1); at++) {
      const { y, m, d } = BS.parts(at);
      const sky = panchang(at);
      const [now] = sky.tithi;
      const until = dayOf(now.end) === at ? ", until " + clock(now.end) : "";
      out.push({
        at,
        id: y + "-" + two(m) + "-" + two(d),
        title: longBS(at, BS, 1) + " " + SHORT[weekday(at)] + "बार - " + longAD(at),
        text: [...events(at, BS).map((x) => x.nameNp + " - " + x.name), longBS(at) + ", " + WEEKDAYS[weekday(at)], now.name + until,
          "Sunrise " + clock(sky.sunrise) + ", sunset " + clock(sky.sunset)].join(". ") + ".",
      });
    }
    return out;
  };
  window.draw = (at) => {
    const { y, m, d } = BS.parts(at);
    const box = document.getElementById("month");
    box.replaceChildren();
    delete box.dataset.month;
    box.dataset.day = at; // the ring is not drawn stroke by stroke
    drawMonth(box, at, at, () => {}, (day) => events(day, BS).filter((x) => x.holiday).map((x) => ({ ...x, nameNp: "" })));
    box.classList.toggle("six", box.querySelectorAll("tbody tr").length > 5);
    const big = el("p", { className: "day" }, longBS(at, BS, 1).replace(/,.*/, ""));
    document.getElementById("about").replaceChildren(
      big,
      el("p", { className: "year" }, nepali.n(y) + ", " + SHORT[weekday(at)] + "बार"),
      el("p", { className: "ad" }, longAD(at)),
      el("p", { className: "more" }, WEEKDAYS[weekday(at)] + ", " + panchang(at).tithi[0].name),
      ...events(at, BS).slice(0, 2).map((x) => el("p", { className: "feast" + (x.holiday ? " holiday" : "") }, x.nameNp)),
      el("p", { className: "site" }, "npdatetime · Nepali patro"),
    );
    fit(big, 104);
  };
  await document.fonts.ready;
  window.ready = true;
</script>`;

const escape = (text) => text.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");

const tags = ({ id, title, text }, address) => ({
  "og:title": title,
  "og:description": text,
  "og:url": URL_OF_SITE + address,
  "og:image": `${URL_OF_SITE}patro/${id}.jpg`,
  "og:image:type": "image/jpeg",
  "og:image:width": "960",
  "og:image:height": "504",
  "og:image:alt": title,
});

const dayPage = (day) => `<!doctype html>
<html lang="en">
<meta charset="utf-8">
<title>${escape(day.title)}</title>
<meta name="description" content="${escape(day.text)}">
<meta name="viewport" content="width=device-width">
<link rel="canonical" href="${URL_OF_SITE}patro/">
<meta property="og:type" content="website">
<meta property="og:site_name" content="npdatetime">
${Object.entries(tags(day, `patro/${day.id}`))
  .map(([name, value]) => `<meta property="${name}" content="${escape(value)}">`)
  .join("\n")}
<meta name="twitter:card" content="summary_large_image">
<script>location.replace("./?date=BS:${day.id}" + location.hash)</script>
<p><a href="./?date=BS:${day.id}">${escape(day.title)}</a></p>
</html>
`;

/** Put new values into the tags that website/templates/main.html wrote. */
function retag(path, values) {
  let html = readFileSync(path, "utf8");

  for (const [name, value] of Object.entries(values)) {
    const tag = new RegExp(`(<meta property="${name}" content=")[^"]*`);
    if (!tag.test(html)) throw new Error(`${path} has no ${name}`);
    html = html.replace(tag, (_, start) => start + escape(value));
  }

  writeFileSync(path, html);
}

const server = createServer((request, response) => {
  const path = new URL(request.url, "http://x").pathname;
  const file = join(SITE, path);
  if (path === "/") return response.setHeader("Content-Type", "text/html").end(PAGE);
  if (!existsSync(file)) return response.writeHead(404).end();
  response.setHeader("Content-Type", TYPES[extname(path)] || "application/octet-stream").end(readFileSync(file));
});

await new Promise((done) => server.listen(0, "127.0.0.1", done));
const browser = await chromium.launch({ args: ["--disable-partial-raster"] });

try {
  const open = async () => {
    const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 0.8, reducedMotion: "reduce" });
    page.on("pageerror", (error) => console.error(error));
    await page.goto(`http://127.0.0.1:${server.address().port}/`);
    await page.waitForFunction(() => window.ready);
    await page.evaluate(() => window.draw(20000)); // the fonts are loaded when they are first used
    await page.evaluate(() => document.fonts.ready.then(() => undefined));

    const missing = await page.evaluate(() =>
      ["Eczar", "Mukta", "Alegreya Sans"].filter((x) => ![...document.fonts].some((f) => f.family.replace(/"/g, "") === x && f.status === "loaded")),
    );

    if (missing.length) throw new Error(`Fonts are missing: ${missing}`);
    return page;
  };

  const first = await open();
  const today = Math.floor((Date.now() + 20_700_000) / 86_400_000); // the day in Nepal
  const days = await first.evaluate((at) => window.days(at), today);

  // Always the same pages in the same order, so that a picture has the same bytes each night and is not stored again.
  const work = async (page, k, pages) => {
    for (const day of days.filter((_, i) => i % pages.length === k)) {
      await page.evaluate((at) => window.draw(at), day.at);
      writeFileSync(join(SITE, "patro", `${day.id}.jpg`), await page.screenshot({ type: "jpeg", quality: 70 }));
      writeFileSync(join(SITE, "patro", `${day.id}.html`), dayPage(day));
    }
  };

  await Promise.all([first, ...(await Promise.all([open(), open()]))].map(work));

  const now = days.find((day) => day.at === today);
  retag(join(SITE, "patro/index.html"), tags({ ...now, title: `Nepali patro: ${now.title}` }, "patro/"));
  const { "og:title": _, ...home } = tags({ ...now, text: `Today is ${now.title}. Convert BS and AD dates, and add a Nepali date picker to your page.` }, "");
  retag(join(SITE, "index.html"), home);
  console.log(`Link previews for ${days.length} days. Today is ${now.id}.`);
} finally {
  await browser.close();
  server.close();
}
