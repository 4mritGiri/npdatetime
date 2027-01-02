/** The map of the sky over Kathmandu: stars, constellations, planets, the sun and the moon, drawn on a canvas. */

import { el, longAD } from "./calendar.js";
import { photo } from "./light.js";
import { WINDS, face, ready } from "./moon.js";
import { clock, dayOf, moon, sky, sunDay } from "./panchang.js";

const RAD = Math.PI / 180;

// Stars with a name in the panchang or in old stories, and the signs of the zodiac
const NEPALI = {
  Sun: "सूर्य",
  Moon: "चन्द्र",
  Aldebaran: "रोहिणी",
  Spica: "चित्रा",
  Arcturus: "स्वाती",
  Regulus: "मघा",
  Antares: "ज्येष्ठा",
  Altair: "श्रवण",
  Betelgeuse: "आर्द्रा",
  Pollux: "पुनर्वसु",
  Alcyone: "कृत्तिका",
  Shaula: "मूल",
  Vega: "अभिजित",
  Sirius: "लुब्धक",
  Canopus: "अगस्त्य",
  Polaris: "ध्रुवतारा",
  "Big Dipper": "सप्तर्षि",
  Aries: "मेष",
  Taurus: "वृष",
  Gemini: "मिथुन",
  Cancer: "कर्कट",
  Leo: "सिंह",
  Virgo: "कन्या",
  Libra: "तुला",
  Scorpius: "वृश्चिक",
  Sagittarius: "धनु",
  Capricornus: "मकर",
  Aquarius: "कुम्भ",
  Pisces: "मीन",
};

const PLANET = { Mercury: "#d8cfc4", Venus: "#fff6dc", Mars: "#ff9a6b", Jupiter: "#ffe2b8", Saturn: "#f3dc9a" };

// From blue to red stars, by their colour index in tenths
const TINTS = [
  [-1, "#b4c8ff"],
  [2, "#d6e1ff"],
  [5, "#f8f7ff"],
  [8, "#fff3dc"],
  [12, "#ffdcae"],
  [99, "#ffc18a"],
];

// The sky over us and at the horizon, by the height of the sun
const SKIES = [
  [-18, [4, 8, 18], [14, 22, 42]],
  [-12, [7, 14, 34], [28, 38, 68]],
  [-6, [14, 30, 66], [92, 78, 92]],
  [0, [26, 58, 104], [170, 124, 98]],
  [8, [34, 82, 138], [104, 148, 184]],
];

const vector = (ascension, declination) => [
  Math.cos(declination * RAD) * Math.cos(ascension * RAD),
  Math.cos(declination * RAD) * Math.sin(ascension * RAD),
  Math.sin(declination * RAD),
];

/** A direction as [east, north, up]. */
const towards = (azimuth, altitude) => vector(90 - azimuth, altitude);
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const circle = (x) => ((x % 360) + 360) % 360;
const placeOf = ([east, north, up]) => ({ azimuth: circle(Math.atan2(east, north) / RAD), altitude: Math.asin(Math.max(-1, Math.min(1, up))) / RAD });

/** The stars, each direction as a vector in the coordinates of 2000. */
async function load() {
  const answer = await fetch(new URL("./stars.json", import.meta.url));
  if (!answer.ok) throw new Error(`The stars answered ${answer.status}`);
  const data = await answer.json();
  const at = (a, d) => vector(a / 100, d / 100);
  const lines = (list) => list.map((x) => Array.from({ length: x.length / 2 }, (_, i) => at(x[2 * i], x[2 * i + 1])));
  return {
    stars: data.stars.map(([a, d, magnitude, colour, name]) => ({
      kind: "Star",
      name,
      magnitude: magnitude / 10,
      tint: TINTS.find(([most]) => colour <= most)[1],
      star: at(a, d),
    })),
    constellations: data.constellations.map(([name, , a, d, drawn]) => ({ kind: "Constellation", name, star: at(a, d), lines: lines(drawn) })),
    patterns: data.patterns.map(([name, drawn]) => ({
      kind: "Star pattern",
      name: name === "Belt" ? "Orion's Belt" : name,
      star: at(...middle(drawn)),
      lines: lines(drawn),
    })),
    milkyWay: data.milkyWay.map(([a, d, level]) => [vector(a / 10, d / 10), level]),
  };
}

/** The middle of a small pattern. */
function middle(drawn) {
  const sum = [0, 0, 0];
  for (const x of drawn) for (let i = 0; i < x.length; i += 2) vector(x[i] / 100, x[i + 1] / 100).forEach((v, k) => (sum[k] += v));
  const long = Math.hypot(...sum);
  return [(Math.atan2(sum[1], sum[0]) / RAD) * 100, (Math.asin(sum[2] / long) / RAD) * 100];
}

/** Put the map into `box`. Returns a function that draws it for a moment. `go(moment)` is called for another one. */
export function skyMap(box, go) {
  let data = { stars: [], constellations: [], patterns: [], milkyWay: [] };
  let moment = Date.now();
  let now = sky(moment);
  let whole = null; // the moon with its phase
  let [azimuth, altitude, field] = [180, 27, 120];
  let chosen = null;
  let begun = false;
  let shown = []; // what can be clicked, with its place on the canvas
  let frame = 0;
  let disc; // the face of the moon
  const sunPhoto = Object.assign(new Image(), { onload: () => ask(), src: photo("sun") });

  const canvas = el("canvas", { tabIndex: 0 });
  canvas.setAttribute("role", "application");
  canvas.setAttribute("aria-label", "Map of the sky. Arrow keys look around, plus and minus zoom.");
  const context = canvas.getContext("2d");

  const button = (className, label, text, act) => {
    const node = el("button", { type: "button", className, title: label, ariaLabel: label }, text);
    node.addEventListener("click", act);
    return node;
  };

  const needle = el("i", { ariaHidden: "true" });
  const full = button("np-map-full", "Full screen", "⛶", () => (document.fullscreenElement ? document.exitFullscreen() : box.requestFullscreen()));
  full.hidden = !document.fullscreenEnabled;
  const card = el("div", { className: "np-map-card", role: "status" });
  const search = el("input", { type: "search", placeholder: "Star, planet or constellation", ariaLabel: "Find in the sky" });
  const names = el("datalist", { id: "np-sky-names" });
  search.setAttribute("list", names.id);
  const quick = el("div", { className: "np-map-quick" });

  const toggle = (label) => {
    const input = el("input", { type: "checkbox", checked: true });
    input.addEventListener("change", ask);
    return [input, el("label", {}, input, ` ${label}`)];
  };

  const [lined, linesLabel] = toggle("Lines");
  const [named, namesLabel] = toggle("Names");

  const view = el(
    "div",
    { className: "np-map-view" },
    canvas,
    card,
    el(
      "div",
      { className: "np-map-tools" },
      full,
      button("np-map-north", "Look north", needle, () => look(0, altitude)),
      button("", "Closer", "+", () => zoom(0.75)),
      button("", "Wider", "−", () => zoom(1 / 0.75)),
    ),
  );

  box.replaceChildren(el("div", { className: "np-map-find" }, search, names, quick, el("div", { className: "np-map-show" }, linesLabel, namesLabel)), view);

  /* ---- looking around ---- */
  function look(a, h, f = field) {
    azimuth = circle(a);
    altitude = Math.max(-25, Math.min(89.9, h));
    field = Math.max(12, Math.min(170, f));
    ask();
  }

  const zoom = (by) => look(azimuth, altitude, field * by);
  const scale = () => Math.max(canvas.width, canvas.height) / (4 * Math.tan((field * RAD) / 4));
  const fingers = new Map();
  let moved = 0;

  canvas.addEventListener("pointerdown", (e) => {
    canvas.setPointerCapture(e.pointerId);
    fingers.set(e.pointerId, [e.clientX, e.clientY]);
    if (fingers.size === 1) moved = 0;
  });

  canvas.addEventListener("pointermove", (e) => {
    const before = fingers.get(e.pointerId);
    if (!before) return;
    const other = [...fingers].find(([id]) => id !== e.pointerId)?.[1];
    const [dx, dy] = [e.clientX - before[0], e.clientY - before[1]];
    moved += Math.abs(dx) + Math.abs(dy);
    fingers.set(e.pointerId, [e.clientX, e.clientY]);

    if (other) {
      const apart = (x, y) => Math.hypot(x - other[0], y - other[1]) || 1;
      return zoom(apart(...before) / apart(e.clientX, e.clientY));
    }

    const degrees = canvas.width / canvas.clientWidth / scale() / RAD;
    look(azimuth - (dx * degrees) / Math.max(0.25, Math.cos(altitude * RAD)), altitude + dy * degrees);
  });

  const up = (e) => {
    if (fingers.delete(e.pointerId) && e.type === "pointerup" && !fingers.size && moved < 6) pick(e.offsetX, e.offsetY);
  };

  canvas.addEventListener("pointerup", up);
  canvas.addEventListener("pointercancel", up);

  // The wheel belongs to the page, until someone has clicked the map.
  canvas.addEventListener(
    "wheel",
    (e) => {
      if (!e.ctrlKey && document.activeElement !== canvas && !document.fullscreenElement) return;
      e.preventDefault();
      zoom(Math.exp(Math.max(-60, Math.min(60, e.deltaY)) / 400));
    },
    { passive: false },
  );

  canvas.addEventListener("keydown", (e) => {
    const step = field / 12;

    const act = {
      ArrowLeft: () => look(azimuth - step, altitude),
      ArrowRight: () => look(azimuth + step, altitude),
      ArrowUp: () => look(azimuth, altitude + step),
      ArrowDown: () => look(azimuth, altitude - step),
      "+": () => zoom(0.8),
      "=": () => zoom(0.8),
      "-": () => zoom(1.25),
    }[e.key];

    if (!act || e.ctrlKey || e.metaKey) return;
    e.preventDefault();
    act();
  });

  /* ---- finding ---- */
  const bodies = () => [
    { kind: "Star", name: "Sun", ...now.sun },
    { kind: "The Earth's moon", name: "Moon", ...now.moon },
    ...now.planets.map((x) => ({ kind: "Planet", ...x })),
  ];

  const nepali = (x) => x.nameNp || NEPALI[x.name];
  const say = (x) => [x.name, nepali(x)].filter(Boolean).join(" ");
  const things = () => [...bodies(), ...data.stars.filter((x) => x.name), ...data.constellations, ...data.patterns];
  /** The thing as it is now: a body moves between the draws. */
  const fresh = (x) => (x.star ? { ...x, ...placeOf(turned(x.star)) } : bodies().find((b) => b.name === x.name));

  function choose(x, turnTo) {
    chosen = x;
    turn = null;

    if (turnTo) {
      const { azimuth: a, altitude: h } = fresh(x);
      // What is down is under the ground of the map. Then look at the horizon where it is.
      look(a, h > 0 ? h : 20, Math.min(field, 90));
    }

    ask();
  }

  function pick(x, y) {
    const ratio = canvas.width / canvas.clientWidth;

    const near = shown
      .map((s) => [Math.hypot(s.x / ratio - x, s.y / ratio - y) - (s.size || 0) / ratio, s.thing])
      .filter(([away]) => away < 16)
      .sort((a, b) => a[0] - b[0]);

    choose(near[0]?.[1] ?? null);
  }

  search.addEventListener("input", () => {
    const asked = search.value.trim().toLowerCase();
    const found = asked && things().find((x) => [x.name, nepali(x), say(x)].some((n) => n?.toLowerCase() === asked));
    if (found) choose(found, true);
  });

  search.addEventListener("keydown", (e) => {
    if (e.key !== "Enter") return;
    e.preventDefault();
    const asked = search.value.trim().toLowerCase();
    const found = asked && things().find((x) => say(x).toLowerCase().includes(asked));
    if (found) choose(found, true);
    else if (asked) card.replaceChildren(el("p", {}, `Nothing here is called “${search.value.trim()}”.`));
  });

  /** When a thing rises or sets next, looked for in steps of ten minutes: { at, rises }, or null when it never does. */
  let turn = null;

  function nextTurn(x) {
    if (turn && moment >= turn.from && moment < (turn.at ?? turn.from + 3600000)) return turn;

    if (x.name === "Moon") {
      whole ??= moon(moment);
      return (turn = { from: moment, at: whole.up ? whole.set : whole.rise, rises: !whole.up });
    }

    if (x.name === "Sun") {
      const day = dayOf(moment);

      const [at, rises] = [day, day + 1]
        .flatMap((d) => [
          [sunDay(d).sunrise, true],
          [sunDay(d).sunset, false],
        ])
        .find(([t]) => t > moment);

      return (turn = { from: moment, at, rises });
    }

    const edge = x.star ? -0.57 : 0; // stars are drawn without the bending of light

    const height = (at) => {
      const then = sky(at);
      return (x.star ? placeOf(turned(x.star, then)) : then.planets.find((p) => p.name === x.name)).altitude - edge;
    };

    const step = 600000;
    let before = height(moment);

    for (let at = moment + step; at < moment + 26 * 3600000; at += step) {
      const next = height(at);
      if (next > 0 !== before > 0) return (turn = { from: moment, at: at - step * (next / (next - before)), rises: next > 0 });
      before = next;
    }

    return (turn = { from: moment, at: null, rises: before > 0 });
  }

  function tell() {
    if (!chosen) return card.replaceChildren();
    const x = fresh(chosen);
    const next = nextTurn(x);
    const key = `${say(x)} ${x.altitude.toFixed(1)} ${x.azimuth.toFixed(1)} ${next.at}`;
    if (card.dataset.key === key && card.firstChild) return;
    card.dataset.key = key;

    const rows = [
      ["Height", `${Math.abs(x.altitude).toFixed(1)}° ${x.altitude < 0 ? "below the horizon" : "above the horizon"}`],
      ["Direction", `${x.azimuth.toFixed(1)}° ${WINDS[Math.round(x.azimuth / 45) % 8]}`],
    ];

    if (x.magnitude !== undefined) rows.push(["Magnitude", x.magnitude.toFixed(1)]);
    if (x.distance)
      rows.push(["Distance", x.distance > 1e7 ? `${(x.distance / 1e6).toFixed(0)} million km` : `${Math.round(x.distance).toLocaleString("en")} km`]);
    const time = next.at && `${clock(next.at)}${dayOf(next.at) === dayOf(moment) ? "" : `, ${longAD(dayOf(next.at)).replace(/,.*/, "")}`}`;
    rows.push(next.at ? [next.rises ? "Rises" : "Sets", time] : ["", next.rises ? "Never sets" : "Never rises here"]);

    card.replaceChildren(
      el("b", {}, x.name || "Star without a name", ...(nepali(x) ? [" ", el("span", { lang: "ne" }, nepali(x))] : [])),
      el("small", {}, x.kind),
      el("dl", {}, ...rows.flatMap(([a, b]) => [el("dt", {}, a), el("dd", {}, b)])),
      ...(next.rises && next.at
        ? [
            button("np-map-go", "See the sky at that time", "See it rise", () => {
              go(next.at + 2400000);
              choose(chosen, true);
            }),
          ]
        : []),
      button("np-map-close", "Close", "×", () => choose(null)),
    );
  }

  /* ---- drawing ---- */
  /** From the coordinates of 2000 to east, north and up. */
  const turned = (v, { stars } = now) => [0, 3, 6].map((i) => stars[i] * v[0] + stars[i + 1] * v[1] + stars[i + 2] * v[2]);
  let glow = null;

  function paint() {
    frame = 0;
    const ratio = Math.min(2, devicePixelRatio || 1);
    const [w, h] = [Math.round(canvas.clientWidth * ratio), Math.round(canvas.clientHeight * ratio)];
    if (!w || !h) return;
    if (canvas.width !== w || canvas.height !== h) Object.assign(canvas, { width: w, height: h });
    const c = context;
    const s = scale();
    const [sa, ca, sh, ch] = [Math.sin(azimuth * RAD), Math.cos(azimuth * RAD), Math.sin(altitude * RAD), Math.cos(altitude * RAD)];

    const eye = [
      [ca, -sa, 0],
      [-sa * sh, -ca * sh, ch],
      [sa * ch, ca * ch, sh],
    ]; // right, up and forward

    const project = (axes, v) => {
      const k = (2 * s) / (1 + Math.max(-0.999, dot(axes[2], v)));
      return [w / 2 + dot(axes[0], v) * k, h / 2 - dot(axes[1], v) * k, dot(axes[2], v)];
    };

    const stars = eye.map((row) => [0, 1, 2].map((k) => row[0] * now.stars[k] + row[1] * now.stars[3 + k] + row[2] * now.stars[6 + k]));
    const inside = ([x, y, z], more = 0) => z > -0.7 && x > -more && x < w + more && y > -more && y < h + more;

    // the sky
    const light = now.sun.altitude;

    const i = Math.max(
      1,
      SKIES.findIndex(([height]) => height >= light),
    );

    const [from, to] = light > 8 ? [SKIES[4], SKIES[4]] : [SKIES[i - 1], SKIES[i]];
    const part = Math.max(0, Math.min(1, (light - from[0]) / (to[0] - from[0] || 1)));
    const mix = (k) => `rgb(${from[k].map((x, n) => Math.round(x + (to[k][n] - x) * part)).join()})`;
    const horizon = h / 2 + 2 * s * Math.tan((altitude * RAD) / 2); // down the middle
    const gradient = c.createLinearGradient(0, Math.min(horizon, h * 2), 0, horizon - Math.max(h * 0.9, s));
    gradient.addColorStop(0, mix(2));
    gradient.addColorStop(1, mix(1));
    c.fillStyle = gradient;
    c.fillRect(0, 0, w, h);
    const dark = Math.max(0, Math.min(1, (-light - 2) / 12)); // 0 by day, 1 at night

    // the Milky Way
    if (dark > 0) {
      if (!glow) {
        glow = Object.assign(document.createElement("canvas"), { width: 64, height: 64 });
        const g = glow.getContext("2d");
        const soft = g.createRadialGradient(32, 32, 0, 32, 32, 32);
        soft.addColorStop(0, "rgba(170,190,235,1)");
        soft.addColorStop(0.5, "rgba(170,190,235,.35)");
        soft.addColorStop(1, "rgba(170,190,235,0)");
        g.fillStyle = soft;
        g.fillRect(0, 0, 64, 64);
      }

      c.globalCompositeOperation = "lighter";
      const size = s * 0.075;

      for (const [v, level] of data.milkyWay) {
        const p = project(stars, v);
        const wide = (size * 2) / (1 + Math.max(-0.7, p[2]));
        if (!inside(p, wide)) continue;
        c.globalAlpha = dark * 0.02 * level;
        c.drawImage(glow, p[0] - wide, p[1] - wide, wide * 2, wide * 2);
      }

      c.globalAlpha = 1;
      c.globalCompositeOperation = "source-over";
    }

    // constellations
    const draw = (list, style, width) => {
      c.beginPath();

      for (const line of list) {
        let last = null;

        for (const v of line) {
          const p = project(stars, v);

          if (last && p[2] > -0.5 && last[2] > -0.5 && (inside(p, w / 2) || inside(last, w / 2))) {
            c.moveTo(last[0], last[1]);
            c.lineTo(p[0], p[1]);
          }

          last = p;
        }
      }

      c.strokeStyle = style;
      c.lineWidth = width * ratio;
      c.stroke();
    };

    if (lined.checked) for (const x of data.constellations) if (x !== chosen) draw(x.lines, "rgba(150,185,225,.42)", 1);
    if (chosen?.lines) draw(chosen.lines, "#ffc83d", 2);

    shown = [];
    const font = getComputedStyle(box).fontFamily;
    const texts = [];
    const write = (text, x, y, style, size = 13, align = "center") => named.checked && texts.push([text, x, y, style, size, align]);

    for (const x of data.constellations) {
      const p = project(stars, x.star);
      if (!inside(p)) continue;
      shown.push({ x: p[0], y: p[1], thing: x, size: 12 });
      if (field < 130) write(field < 75 ? say(x) : x.name, p[0], p[1], x === chosen ? "#ffc83d" : "rgba(160,190,225,.8)", 13);
    }

    // stars
    const bright = (1 + Math.max(0, (70 - field) / 70)) * ratio;
    const faintest = field > 110 ? 4.6 : field > 60 ? 5.2 : 6;
    const nameUp = field > 110 ? 0.6 : field > 60 ? 1.7 : field > 35 ? 2.8 : 6;
    c.globalAlpha = 0.55 + 0.45 * dark;

    for (const x of data.stars) {
      if (x.magnitude > faintest) break;
      const p = project(stars, x.star);
      if (!inside(p, 8)) continue;
      const r = Math.max(0.7, (5.6 - x.magnitude) * 0.58) * bright;
      c.fillStyle = x.tint;

      if (x.magnitude < 1.6) {
        const full = c.globalAlpha;
        c.globalAlpha = full * 0.2;
        c.beginPath();
        c.arc(p[0], p[1], r * 2.3, 0, 7);
        c.fill();
        c.globalAlpha = full;
      }

      c.beginPath();
      c.arc(p[0], p[1], r, 0, 7);
      c.fill();
      if (x.name || x.magnitude < 4) shown.push({ x: p[0], y: p[1], thing: x, size: r });
      if (x.name && x.magnitude <= nameUp && x !== chosen) write(say(x), p[0] + r + 5 * ratio, p[1] + 4 * ratio, "rgba(235,240,250,.85)", 12.5, "left");
    }

    c.globalAlpha = 1;

    // the sun, the planets and the moon
    for (const x of bodies()) {
      const v = towards(x.azimuth, x.altitude);
      const p = project(eye, v);
      if (!inside(p, 60 * ratio)) continue;
      let r;

      if (x.name === "Sun") {
        r = Math.max(15 * ratio, s * 0.0093);
        const shine = c.createRadialGradient(p[0], p[1], r * 0.8, p[0], p[1], r * 6);
        shine.addColorStop(0, "rgba(255,214,110,.75)");
        shine.addColorStop(1, "rgba(255,214,110,0)");
        c.fillStyle = shine;
        c.fillRect(p[0] - r * 6, p[1] - r * 6, r * 12, r * 12);
        // its flames are around the disc, so the picture is larger
        if (sunPhoto.complete && sunPhoto.naturalWidth) c.drawImage(sunPhoto, p[0] - r * 1.255, p[1] - r * 1.255, r * 2.51, r * 2.51);
      } else if (x.name === "Moon") {
        r = Math.max(15 * ratio, s * 0.009);
        whole ??= moon(moment);
        disc = face(64, whole.elongation, { edge: whole.litEdge, north: whole.north }, disc);
        const over = project(eye, towards(x.azimuth, x.altitude + 0.2));
        c.save();
        c.translate(p[0], p[1]);
        c.rotate(Math.atan2(over[0] - p[0], p[1] - over[1]) - whole.north * RAD);
        c.drawImage(disc, -r, -r, 2 * r, 2 * r);
        c.restore();
      } else {
        r = Math.max(2.4, 3.6 - x.magnitude * 0.55) * ratio;
        c.fillStyle = PLANET[x.name];
        c.beginPath();
        c.arc(p[0], p[1], r, 0, 7);
        c.fill();
      }

      shown.push({ x: p[0], y: p[1], thing: x, size: r });
      write(say(x), p[0], p[1] + r + 15 * ratio, "#ffe9b8", 13.5);
    }

    const label = ([text, x, y, style, size, align]) => {
      c.font = `600 ${size * ratio}px ${font}`;
      c.textAlign = align;
      c.lineWidth = 3 * ratio;
      c.lineJoin = "round";
      c.strokeStyle = "rgba(6,12,26,.55)";
      c.strokeText(text, x, y);
      c.fillStyle = style;
      c.fillText(text, x, y);
    };

    // Planets first, then stars, then constellations. A name that would be on another one is left out.
    const taken = [];

    for (const text of texts.reverse()) {
      const [words, x, y, , size, align] = text;
      c.font = `600 ${size * ratio}px ${font}`;
      const long = c.measureText(words).width;
      const from = align === "left" ? x : x - long / 2;
      const space = [from - 3, y - size * ratio, from + long + 3, y + 4 * ratio];
      if (taken.some((t) => space[0] < t[2] && space[2] > t[0] && space[1] < t[3] && space[3] > t[1])) continue;
      taken.push(space);
      label(text);
    }

    // the ground hides what is below the horizon, which is a circle on this map
    c.beginPath();
    const near = Math.abs(altitude) < 0.3 ? 0.3 : altitude;
    const front = h / 2 + 2 * s * Math.tan((near * RAD) / 2);
    const back = h / 2 - (2 * s) / Math.tan((near * RAD) / 2);
    if (near > 0) c.rect(-10, -10, w + 20, h + 20);
    c.arc(w / 2, (front + back) / 2, Math.abs(front - back) / 2, 0, 2 * Math.PI);
    c.fillStyle = "rgba(9,15,16,.86)";
    c.fill("evenodd");
    c.beginPath();
    c.arc(w / 2, (front + back) / 2, Math.abs(front - back) / 2, 0, 2 * Math.PI);
    c.strokeStyle = "rgba(190,205,215,.5)";
    c.lineWidth = ratio;
    c.stroke();

    WINDS.forEach((name, k) => {
      const p = project(eye, towards(k * 45, 0));
      if (inside(p)) label([name, p[0], p[1] + 20 * ratio, k % 2 ? "rgba(200,212,222,.8)" : "#fff", k % 2 ? 12 : 16, "center"]);
    });

    if (chosen) {
      const x = fresh(chosen);
      const p = project(eye, towards(x.azimuth, x.altitude));

      if (inside(p) && !chosen.lines) {
        c.beginPath();
        c.arc(p[0], p[1], (x.name === "Sun" || x.name === "Moon" ? 24 : 13) * ratio, 0, 7);
        c.strokeStyle = "#ffc83d";
        c.lineWidth = 2 * ratio;
        c.stroke();
        if (chosen.name && chosen.star) label([say(chosen), p[0], p[1] - 20 * ratio, "#ffc83d", 14, "center"]);
      }
    }

    needle.style.transform = `rotate(${-azimuth}deg)`;
    tell();
  }

  function ask() {
    frame ||= requestAnimationFrame(paint);
  }

  /** Begin where something bright is to be seen: the sun by day, then the moon or a planet. */
  function begin() {
    const bright =
      now.sun.altitude > 0 ? now.sun : [now.moon, ...now.planets].filter((x) => x.altitude > 5).sort((a, b) => (a.magnitude ?? -12) - (b.magnitude ?? -12))[0];

    look(bright?.azimuth ?? 180, Math.max(altitude, (bright?.altitude ?? 0) - 22));
  }

  new ResizeObserver(ask).observe(canvas);
  ready.then(ask);
  const list = () => names.replaceChildren(...things().map((x) => el("option", { value: say(x) })));

  load()
    .then((loaded) => {
      data = loaded;
      list();
      const fast = ["Moon", "Sun", "Venus", "Mars", "Jupiter", "Saturn", "Mercury", "Polaris", "Orion", "Big Dipper"];
      const all = things();

      quick.replaceChildren(
        ...fast.map((name) => {
          const x = all.find((t) => t.name === name);
          const node = el("button", { type: "button" }, name, ...(nepali(x) ? [" ", el("span", { lang: "ne" }, nepali(x))] : []));
          node.addEventListener("click", () => choose(x, true));
          return node;
        }),
      );

      ask();
    })
    .catch((error) => {
      console.error(error);
      card.replaceChildren(el("p", {}, "The stars could not be loaded. The sun, the moon and the planets are there."));
    });

  return (next) => {
    moment = next;
    now = sky(moment);
    whole = null;

    if (!begun) {
      begun = true;
      begin();
    }

    ask();
  };
}
