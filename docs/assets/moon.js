/** The moon of the patro: its face, where it is now, its way over the sky, and how the light moves through a lunar month. */
import { el } from "./calendar.js";
import { clock, dayOf, moon, moonPhase } from "./panchang.js";

const MONTH = 29.530589; // days from new moon to new moon, on average
const turn = (x) => ((x % 360) + 360) % 360;

/* ---- the face ---- */
// A photo of the near side and how its ground leans, from NASA's maps of the moon. website/moon_maps.py made the file.
const LEAN = 0.7; // the largest lean in the file
const FILE_RADIUS = 254 / 256;
let photo = null;
let early = []; // faces from before the photo was there
/** Done when faces are drawn with the photo. Without it they are only light and shadow. */
export const ready = (async () => {
  const image = new Image();
  image.src = new URL("./moon.webp", import.meta.url).href;
  await image.decode();
  photo = image;
  grounds.clear();
  for (const canvas of early) canvas.again();
  early = [];
})().catch(() => {});

const grounds = new Map();
/** For a face of `size` pixels: of each pixel how much is on the disc, its colour, and the direction its ground looks at. */
function ground(size) {
  if (grounds.has(size)) return grounds.get(size);
  let maps = null;
  if (photo) {
    const context = Object.assign(document.createElement("canvas"), { width: size * 4, height: size }).getContext("2d", { willReadFrequently: true });
    context.imageSmoothingQuality = "high";
    context.drawImage(photo, 0, 0, size * 4, size);
    maps = context.getImageData(0, 0, size * 4, size).data;
    // The corner is grey. Some browsers give other colours than are there, against tracking.
    if (Math.abs(maps[0] - 128) > 6 || Math.abs(maps[1] - 128) > 6) maps = null;
  }
  const n = size * size;
  const made = { cover: new Float32Array(n), colour: new Float32Array(n * 3), looks: new Float32Array(n * 3), depth: new Float32Array(n), x: new Float32Array(n), y: new Float32Array(n) };
  const radius = (size / 2) * FILE_RADIUS;
  for (let i = 0; i < n; i++) {
    const column = i % size;
    const row = (i - column) / size;
    let x = (column + 0.5 - size / 2) / radius;
    let y = (size / 2 - row - 0.5) / radius;
    const far = Math.hypot(x, y);
    made.cover[i] = Math.min(1, Math.max(0, (1 - far) * radius + 0.5));
    if (far > 1) [x, y] = [x / far, y / far];
    const z = Math.sqrt(Math.max(0, 1 - x * x - y * y));
    const at = (square, channel = 0) => maps[(row * size * 4 + square * size + column) * 4 + channel];
    const steep = LEAN * Math.min(1, z / 0.4); // less at the edge, where a pixel has many hills
    const lean = (square) => (maps ? ((at(square) - 128) / 127) * steep : 0);
    const look = [x + lean(1), y + lean(2), z + lean(3)];
    const long = Math.hypot(...look) || 1;
    const rgb = maps ? [at(0, 0), at(0, 1), at(0, 2)] : [176, 172, 166];
    const grey = (rgb[0] + rgb[1] + rgb[2]) / 3;
    for (let k = 0; k < 3; k++) {
      made.looks[i * 3 + k] = look[k] / long;
      made.colour[i * 3 + k] = (((grey + rgb[k]) / 2 / 255) ** 2.2) * 1.45; // as light, and half as colourful
    }
    [made.x[i], made.y[i], made.depth[i]] = [x, y, z];
  }
  grounds.set(size, made);
  return made;
}
// From an amount of light to a value of the screen.
const SCREEN = Uint8ClampedArray.from({ length: 4097 }, (_, i) => 255 * (i / 4096) ** (1 / 2.2));

/**
 * Draw the moon on `canvas`. `elongation` is its angle from the sun. Without more it stands as in the sky of Nepal when it is
 * highest: north up, and lit on the right while it grows. `edge` and `north` turn the light and the face, in degrees to the left.
 */
function light(canvas, elongation, { edge = turn(elongation) < 180 ? 270 : 90, north = 0 } = {}) {
  const size = canvas.width;
  const { cover, colour, looks, depth, x, y } = ground(size);
  const rad = Math.PI / 180;
  const aside = Math.abs(Math.sin(elongation * rad));
  // the direction of the sun: right, up, and towards us
  const sun = [-Math.sin((edge - north) * rad) * aside, Math.cos((edge - north) * rad) * aside, -Math.cos(elongation * rad)];
  const earth = 0.006 + 0.012 * (1 + Math.cos(elongation * rad)); // light from the Earth, most at new moon
  const context = canvas.getContext("2d");
  const image = context.createImageData(size, size);
  for (let i = 0; i < cover.length; i++) {
    if (!cover[i]) continue;
    const k = i * 3;
    const high = x[i] * sun[0] + y[i] * sun[1] + depth[i] * sun[2]; // how high the sun is there
    const hits = looks[k] * sun[0] + looks[k + 1] * sun[1] + looks[k + 2] * sun[2];
    let lit = 0;
    if (hits > 0 && high > -0.06) {
      // The dust of the moon sends light back to where it comes from, so a full moon is as bright at its edge (Lommel-Seeliger).
      lit = (2 * hits) / (hits + depth[i] + 0.02);
      if (lit > 1) lit = 1 + (lit - 1) * 0.25;
      if (high < 0.1) lit *= (high + 0.06) / 0.16; // the shadows of the hills
    }
    for (let c = 0; c < 3; c++) image.data[i * 4 + c] = SCREEN[Math.min(4096, (colour[k + c] * (lit + earth * (1 + c * 0.25)) * 4096) | 0)];
    image.data[i * 4 + 3] = cover[i] * 255;
  }
  context.putImageData(image, 0, 0);
  canvas.style.transform = north ? `rotate(${-north}deg)` : "";
}

/** A canvas with the moon, for a place of `width` CSS pixels. Give the same `canvas` again to change it. */
export function face(width, elongation, turned, canvas) {
  canvas ??= Object.assign(document.createElement("canvas"), { className: "np-face", width: width * 2, height: width * 2, ariaHidden: "true" });
  canvas.again = () => light(canvas, elongation, turned);
  if (!photo && !early.includes(canvas)) early.push(canvas);
  canvas.again();
  return canvas;
}

/* ---- at a moment ---- */
export const WINDS = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
export const SECONDS = new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Kathmandu", hour: "numeric", minute: "2-digit", second: "2-digit" });
const DATE = new Intl.DateTimeFormat("en-US", { timeZone: "UTC", month: "short", day: "numeric" });
const date = (moment) => DATE.format(dayOf(moment) * 86400000);
/** The time, with its date when it is on another day than `beside`. */
const when = (moment, beside) => `${clock(moment)}${beside !== undefined && dayOf(moment) === dayOf(beside) ? "" : `, ${date(moment)}`}`;
const length = (ms) => {
  const m = Math.max(1, Math.round(ms / 60000));
  return `${m >= 60 ? `${Math.floor(m / 60)} h ` : ""}${m % 60} min`;
};

/**
 * Fill `box` with the moon at `moment`. Called each second, it changes only the words that are new.
 * `phase` is the phase of the day, { name, nameNp }.
 */
export function drawMoon(box, moment, phase, live) {
  const now = moon(moment);
  const height = `${Math.abs(now.altitude).toFixed(1)}° ${now.altitude < 0 ? "below" : "above"} the horizon`;
  const rows = {
    Time: live ? SECONDS.format(moment) : when(moment),
    Direction: `${now.azimuth.toFixed(1)}° ${WINDS[Math.round(now.azimuth / 45) % 8]}`,
    Height: height,
    Distance: `${Math.round(now.distance).toLocaleString("en")} km`,
    "Next new moon": when(now.nextNew),
    "Next full moon": when(now.nextFull),
    [now.up ? "Moonset" : "Next moonrise"]: when(now.up ? now.set : now.rise, moment),
  };
  const key = Object.keys(rows).join();
  if (box.dataset.rows !== key) {
    box.dataset.rows = key;
    box.replaceChildren(
      el("div", { className: "np-luna-face" }, el("div"), el("b"), el("span", {})),
      el("dl", { className: "np-answers" }, ...Object.keys(rows).flatMap((name) => [el("dt", {}, name), el("dd", {}, el("span"), ...(name === "Direction" ? [el("i", { className: "np-arrow", ariaHidden: "true" }, "↑")] : []))])),
    );
  }
  const [picture, percent, name] = box.firstChild.children;
  const look = [now.elongation, now.litEdge, now.north].map(Math.round).join();
  if (picture.dataset.look !== look) {
    picture.dataset.look = look;
    const moon = face(200, now.elongation, { edge: now.litEdge, north: now.north }, picture.firstChild);
    if (!moon.parentNode) picture.append(moon);
  }
  const put = (node, text) => node.textContent !== text && (node.textContent = text);
  put(percent, `${now.lit.toFixed(1)}% lit`);
  if (name.dataset.phase !== phase.name) {
    name.dataset.phase = phase.name;
    name.replaceChildren(`${phase.name} `, el("span", { lang: "ne" }, phase.nameNp));
  }
  box.querySelectorAll("dd > span").forEach((node, i) => put(node, Object.values(rows)[i]));
  box.querySelector(".np-arrow").style.transform = `rotate(${now.azimuth}deg)`;
}

/**
 * The way of the moon from its rise to its set, for a curve: of `moment`, or the next one when it is down. `live` tells how far
 * it is.
 */
export function moonWay(moment, live, beside) {
  const now = moon(moment);
  const { rise, set, highest } = now;
  const up = `Moon up for ${length(set - rise)}`;
  return {
    from: rise,
    to: set,
    gone: live && now.up ? moment : null,
    says: !live ? up : now.up ? `${up}, ${length(set - moment)} left` : `Moon down now, up in ${length(rise - moment)}`,
    labels: [["Moonrise", when(rise, beside)], [`Highest, ${Math.round(now.highestAltitude)}°`, when(highest, beside)], ["Moonset", when(set, beside)]],
    elongation: now.elongation,
  };
}

/* ---- through a lunar month ---- */
const PRESETS = [["New moon", 0], ["Waxing crescent", 45], ["First quarter", 90], ["Waxing gibbous", 135], ["Full moon", 180], ["Waning gibbous", 225], ["Last quarter", 270], ["Waning crescent", 315]];
const [CX, CY, R] = [196, 150, 96];

/** The model in `box`. Returns a function that puts it on a day, by its elongation and phase, unless someone is using it. */
export function moonMonth(box) {
  let angle = 0;
  let ofDay = 0;
  let phaseOfDay = null;
  let follows = true;
  let frame = 0;
  const on = (a, r = R) => [CX - r * Math.cos((a * Math.PI) / 180), CY + r * Math.sin((a * Math.PI) / 180)];
  const marks = PRESETS.map(([, a]) => on(a)).map(([x, y]) => `<circle class="mark" cx="${x}" cy="${y}" r="3"/>`).join("");
  const rays = [-34, 0, 34].map((y) => `<path class="ray" d="M14 ${CY + y}H66M60 ${CY + y - 4}l7 4l-7 4"/>`).join("");
  const options = (rows) => rows.map(([value, text]) => `<option value="${value}">${text}</option>`).join("");
  const sky = (id, title, facing, left, right) => `<div class="np-sky-view" data-sky="${id}"><b>${title}</b><small>${facing}</small><div><span>${left}</span><div></div><span>${right}</span></div><small class="np-side"></small></div>`;
  box.innerHTML = `<div class="np-orbit-top">
      <svg class="np-orbit" viewBox="0 0 320 300" role="img" aria-label="The moon on its way around the Earth, seen from above the North Pole, with the sun on the left">
        <defs><linearGradient id="np-sunlight"><stop offset="0" stop-color="#ffc83d" stop-opacity=".5"/><stop offset="1" stop-color="#ffc83d" stop-opacity="0"/></linearGradient></defs>
        <rect width="74" height="300" fill="url(#np-sunlight)"/>${rays}<text class="sunlight" x="12" y="${CY + 66}">Sunlight</text>
        <circle class="path" cx="${CX}" cy="${CY}" r="${R}"/>${marks}
        <path class="line"/><circle class="earth" cx="${CX}" cy="${CY}" r="19"/><path class="day" d="M${CX} ${CY - 19}a19 19 0 0 0 0 38z"/><text x="${CX}" y="${CY - 29}" text-anchor="middle">Earth</text>
        <circle class="grab" cx="${CX}" cy="${CY}" r="${R}"/>
        <g class="moon"><circle r="13"/><path d="M0 -13a13 13 0 0 0 0 26z"/><circle class="ring" r="17"/></g>
      </svg>
      <div class="np-skies">${sky("north", "From Nepal", "Northern sky, facing south", "East", "West")}${sky("south", "From Australia", "Southern sky, facing north", "West", "East")}</div>
    </div>
    <dl class="np-orbit-says"><div><dt>Phase</dt><dd></dd></div><div><dt>Tithi</dt><dd></dd></div><div><dt>Lit</dt><dd></dd></div><div><dt>Angle from the sun</dt><dd></dd></div></dl>
    <div class="np-orbit-set">
      <label class="np-slide">Day of the lunar month <input type="range" min="0" max="29.5" step="0.1"></label><output></output>
      <button type="button" class="np-play"></button>
      <label>Phase <select data-set="phase">${options([["day", "The chosen day"], ["own", "Your own"], ...PRESETS.map(([name, a]) => [a, name])])}</select></label>
      <label>Seen from <select data-set="sky">${options([["both", "Both"], ["north", "Nepal, the north"], ["south", "The south"]])}</select></label>
    </div>`;
  const q = (selector) => box.querySelector(selector);
  const [phase, tithi, lit, degrees] = box.querySelectorAll(".np-orbit-says dd");
  const slider = q("input");
  const [presets, skies] = box.querySelectorAll("select");
  const play = q(".np-play");

  function draw() {
    const [x, y] = on(angle);
    q(".moon").setAttribute("transform", `translate(${x} ${y})`);
    q(".line").setAttribute("d", `M${CX} ${CY}L${x} ${y}`);
    const names = { ...moonPhase(angle), ...(follows && phaseOfDay) }; // the day has the phase that falls on it
    const grows = angle < 180;
    for (const view of box.querySelectorAll("[data-sky]")) {
      const south = view.dataset.sky === "south";
      const place = view.querySelector(":scope > div > div");
      const moon = face(150, angle, south ? { edge: grows ? 90 : 270, north: 180 } : {}, place.firstChild);
      if (!moon.parentNode) place.append(moon);
      view.querySelector(".np-side").textContent = names.name === "New moon" ? "Dark" : names.name === "Full moon" ? "All lit" : `Lit on the ${grows === south ? "left" : "right"}, it ${grows ? "grows" : "shrinks"}`;
    }
    phase.replaceChildren(`${names.name} `, el("span", { lang: "ne" }, names.nameNp));
    tithi.replaceChildren(`${names.tithi} `, el("span", { lang: "ne" }, names.tithiNp));
    lit.textContent = `${(50 - 50 * Math.cos((angle * Math.PI) / 180)).toFixed(1)}%`;
    degrees.textContent = `${angle.toFixed(1)}°`;
    const days = ((angle / 360) * MONTH).toFixed(1);
    slider.value = days;
    slider.setAttribute("aria-valuetext", `Day ${days}, ${names.name}`);
    q("output").textContent = `${days} days`;
  }
  function stop() {
    cancelAnimationFrame(frame);
    frame = 0;
    play.textContent = "Play";
  }
  function set(next, preset = "own") {
    angle = turn(next);
    presets.value = preset;
    follows = preset === "day";
    draw();
  }
  play.addEventListener("click", () => {
    if (frame) return stop();
    play.textContent = "Pause";
    let last = performance.now();
    const step = (now) => {
      set(angle + ((now - last) / 1000) * 20); // a month in 18 seconds
      last = now;
      frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
  });
  slider.addEventListener("input", () => (stop(), set((Number(slider.value) / MONTH) * 360)));
  presets.addEventListener("change", () => {
    stop();
    if (presets.value === "own") follows = false;
    else set(presets.value === "day" ? ofDay : Number(presets.value), presets.value);
  });
  skies.addEventListener("change", () => (box.dataset.skies = skies.value));

  // the moon is moved by hand along its path
  const svg = q(".np-orbit");
  const toward = (e) => {
    const box = svg.getBoundingClientRect();
    const scale = 320 / box.width;
    set((Math.atan2((e.clientY - box.top) * scale - CY, CX - (e.clientX - box.left) * scale) * 180) / Math.PI);
  };
  for (const part of [q(".grab"), q(".moon")]) {
    part.addEventListener("pointerdown", (e) => {
      stop();
      svg.setPointerCapture(e.pointerId);
      toward(e);
      e.preventDefault();
    });
  }
  svg.addEventListener("pointermove", (e) => svg.hasPointerCapture(e.pointerId) && toward(e));

  stop();
  return (elongation, { name, nameNp }) => {
    ofDay = elongation;
    phaseOfDay = { name, nameNp };
    if (follows) set(elongation, "day");
  };
}
