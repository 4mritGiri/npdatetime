/** The way of the sun or the moon through a whole day, over and under the horizon, for the patro. */

import { el, longAD } from "./calendar.js";
import { STAGES, arrow, compared, highest, length, lightAt, photo, shape, solstices, wind } from "./light.js";
import { SECONDS, face, ready } from "./moon.js";
import { clock, dayOf, midnight, moon, moonPhase, panchang, sky, sunDay } from "./panchang.js";

const HIGH = 250;
const TOP = 16;
const yOf = (altitude) => TOP + ((90 - altitude) / 180) * (HIGH - TOP - 30);
const GROUND = yOf(0);
// The sky over Kathmandu, from night to full day
const SKY = ["#070d1c", "#0c1630", "#172a52", "#2d4a7a", "#4a78a8", "#659dca", "#5596cc"];
const HOUR = 3600000;

/**
 * Put the curve of the "sun" or the "moon" into `box`. Returns a function that draws it for a day; `live` when it goes with
 * the clock. Called again for the same day, it only moves what has moved.
 */
export function wayOf(body, box) {
  let [day, live, width, looked, drawn] = [null, false, 0, null, ""];
  const head = el("figcaption");
  const plot = el("div", { className: "np-plot" });
  const slider = el("input", { type: "range", min: 0, max: 1439, step: 5, ariaLabel: `Time of the day, for the height of the ${body}` });
  const says = el("dl", { className: "np-way-says" });
  const notes = el("div", { className: "np-way-notes" });
  const turned = arrow(0);

  const values = ["Time", "Height", "Direction", body === "sun" ? "Light" : "Lit"].map((name) => {
    const value = el("span");
    says.append(el("dt", {}, name), el("dd", {}, value, ...(name === "Direction" ? [" ", turned] : [])));
    return value;
  });

  box.replaceChildren(head, plot, el("div", { className: "np-way-more" }, says, notes));
  let move = () => {};

  /** Its rise, highest point and set on the day: [[name, moment], …] */
  function turns() {
    if (body === "sun") {
      const { sunrise, noon, sunset } = sunDay(day);
      return [
        ["Rise", sunrise],
        ["Highest", noon],
        ["Set", sunset],
      ];
    }

    const { moonrise, moonset } = panchang(day);
    return [
      ["Rise", moonrise],
      ["Highest", highest(day)],
      ["Set", moonset],
    ].filter(([, at]) => at);
  }

  const top = () => turns().find(([name]) => name === "Highest")?.[1] ?? midnight(day) + 12 * HOUR;

  function draw() {
    const [from, to] = [midnight(day), midnight(day + 1)];
    const x = (at) => ((at - from) / (to - from)) * width;
    const id = (name) => `np-${body}-${name}`;
    const svg = shape("svg", { viewBox: `0 0 ${width} ${HIGH}`, width, height: HIGH, "aria-hidden": "true" });
    // the colours of the sky come and go with the light of the day
    const sun = sunDay(day);

    const dawn = [
      [sun.astronomicalDawn, 0],
      [sun.nauticalDawn, 1],
      [sun.civilDawn, 2],
      [(sun.civilDawn + sun.sunrise) / 2, 3],
      [sun.sunrise, 4],
      [sun.sunrise + 0.7 * HOUR, 5],
      [sun.sunrise + 2.5 * HOUR, 6],
    ];

    const dusk = [
      [sun.sunset - 2.5 * HOUR, 6],
      [sun.sunset - 0.7 * HOUR, 5],
      [sun.sunset, 4],
      [(sun.sunset + sun.civilDusk) / 2, 3],
      [sun.civilDusk, 2],
      [sun.nauticalDusk, 1],
      [sun.astronomicalDusk, 0],
    ];

    const stops = [...dawn, ...dusk];

    const gradient = (name, attributes, list) =>
      shape(
        "linearGradient",
        { id: id(name), ...attributes },
        ...list.map(([offset, colour, opacity = 1]) => shape("stop", { offset, "stop-color": colour, "stop-opacity": opacity })),
      );

    const points = Array.from(
      { length: 145 },
      (_, i) => `${((i / 144) * width).toFixed(1)} ${yOf(sky(from + ((to - from) * i) / 144)[body].altitude).toFixed(1)}`,
    ).join("L");

    const clip = (name, y, height) => shape("clipPath", { id: id(name) }, shape("rect", { x: 0, y, width, height }));
    const past = shape("rect", { x: 0, y: 0, width: 0, height: HIGH });

    svg.append(
      shape(
        "defs",
        {},
        gradient(
          "sky",
          {},
          stops.map(([at, i]) => [(at - from) / (to - from), SKY[i]]),
        ),
        gradient("deep", { x2: 0, y2: 1 }, [
          [0, "#04081a", 0.5],
          [1, "#04081a", 0],
        ]),
        shape(
          "radialGradient",
          { id: id("glow") },
          ...[
            [0, "#ffd08a", 0.95],
            [0.25, "#f79a55", 0.7],
            [0.6, "#c9616a", 0.28],
            [1, "#8a5a8c", 0],
          ].map(([offset, colour, opacity]) => shape("stop", { offset, "stop-color": colour, "stop-opacity": opacity })),
        ),
        shape(
          "radialGradient",
          { id: id("halo") },
          ...[
            [0.35, 0.75],
            [1, 0],
          ].map(([offset, opacity]) =>
            shape("stop", { offset, "stop-color": body === "sun" ? "#ffd98a" : "#e9eef5", "stop-opacity": body === "sun" ? opacity : opacity / 2 }),
          ),
        ),
        clip("up", 0, GROUND),
        clip("down", GROUND, HIGH),
        shape("clipPath", { id: id("past") }, past),
      ),
      shape("rect", { width, height: GROUND, fill: `url(#${id("sky")})` }),
      shape("rect", { width, height: GROUND, fill: `url(#${id("deep")})` }),
      // where the sun comes and goes the horizon glows
      ...[sun.sunrise, sun.sunset].map((at) =>
        shape("ellipse", { cx: x(at), cy: GROUND, rx: (width * 2.1) / 24, ry: GROUND * 0.72, fill: `url(#${id("glow")})`, "clip-path": `url(#${id("up")})` }),
      ),
      shape("rect", { class: "ground", y: GROUND, width, height: HIGH - GROUND }),
    );

    const area = `M0 ${GROUND}L${points}L${width} ${GROUND}Z`;

    for (const part of ["up", "down"]) {
      svg.append(
        shape(
          "g",
          { "clip-path": `url(#${id(part)})` },
          shape("path", { class: part, d: area }),
          shape("path", { class: `${part} past`, d: area, "clip-path": `url(#${id("past")})` }),
        ),
      );
    }

    svg.append(shape("path", { class: "way", d: `M${points}` }), shape("path", { class: "horizon", d: `M0 ${GROUND}H${width}` }));
    const every = width < 420 ? 6 : 3;
    for (let h = 0; h <= 24; h += every)
      svg.append(
        shape(
          "text",
          { class: "hour", x: Math.max(4, Math.min(width - 4, (h / 24) * width)), y: HIGH - 8, "text-anchor": h === 0 ? "start" : h === 24 ? "end" : "middle" },
          `${h % 12 || 12} ${h % 24 < 12 ? "AM" : "PM"}`,
        ),
      );

    for (const [name, at] of turns()) {
      const place = sky(at)[body];
      const rows = [name, clock(at), name === "Highest" ? `${Math.round(place.altitude)}° high` : `${Math.round(place.azimuth)}° ${wind(place.azimuth)}`];
      // beside the curve, which goes down before the rise and after the set
      let anchor = { Rise: "start", Highest: "middle", Set: "end" }[name];
      if (x(at) < 72) anchor = "start";
      if (x(at) > width - 72) anchor = "end";
      const lower = name === "Highest" && width < 460 ? 50 : 0; // on a phone there is no room beside the others

      svg.append(
        shape("path", { class: "tick", d: `M${x(at)} ${GROUND - 5}V${GROUND + 9}` }),
        ...rows.map((row, i) => shape("text", { class: i === 1 ? "time" : "", x: x(at), y: GROUND + 25 + lower + i * 17, "text-anchor": anchor }, row)),
      );
    }

    const size = body === "sun" ? 46 : 32;
    const glow = shape("circle", { r: size * 1.1, fill: `url(#${id("halo")})` });
    const disc = shape("image", { width: size, height: size });
    svg.append(glow, disc);
    plot.replaceChildren(slider, svg);
    notes.replaceChildren(...(body === "sun" ? sunNotes() : []));

    move = () => {
      const moment = looked ?? (live ? Date.now() : top());
      const now = sky(moment)[body];
      const at = Math.max(0, Math.min(width, x(moment)));
      const y = yOf(now.altitude);
      const picture = body === "sun" ? photo("sun") : moonFace(moment);
      if (disc.getAttribute("href") !== picture) disc.setAttribute("href", picture);
      disc.setAttribute("x", at - size / 2);
      disc.setAttribute("y", y - size / 2);
      disc.setAttribute("opacity", now.altitude < -1 ? 0.75 : 1);
      glow.setAttribute("cx", at);
      glow.setAttribute("cy", y);
      glow.setAttribute("visibility", now.altitude < -1 ? "hidden" : "visible");
      past.setAttribute("width", live || looked ? at : 0);
      if (document.activeElement !== slider) slider.value = Math.round((moment - from) / 60000);
      const whole = body === "moon" && moon(moment);

      const texts = [
        live && !looked ? SECONDS.format(moment) : clock(moment),
        `${Math.abs(now.altitude).toFixed(1)}° ${now.altitude < 0 ? "below the horizon" : "high"}`,
        `${Math.round(now.azimuth)}° ${wind(now.azimuth)}`,
        whole ? `${whole.lit.toFixed(1)}%, ${moonPhase(whole.elongation).name}` : STAGES[lightAt(moment)],
      ];

      values.forEach((node, i) => node.textContent !== texts[i] && (node.textContent = texts[i]));
      turned.style.transform = `rotate(${now.azimuth}deg)`;
      slider.setAttribute("aria-valuetext", texts.slice(0, 3).join(", "));
      tellHead(whole);
    };

    move();
  }

  function tellHead(whole) {
    const now = Date.now();
    let text;

    if (body === "sun") {
      const { sunrise, sunset } = sunDay(day);
      text = `The sun is up for ${length(sunset - sunrise)}`;
      if (live) text += now < sunrise ? `, it rises in ${length(sunrise - now)}` : now < sunset ? `, ${length(sunset - now)} left` : "";
    } else {
      const way = live ? (looked ? moon(now) : whole) : moon(top());
      text = `The moon is up for ${length(way.set - way.rise)}`;
      if (live) text = way.up ? `${text}, ${length(way.set - now)} left` : `The moon is down, it rises in ${length(way.rise - now)}`;
      const next = way.nextNew < way.nextFull ? ["new", way.nextNew] : ["full", way.nextFull];
      const about = `Next ${next[0]} moon: ${clock(next[1])}, ${longAD(dayOf(next[1]))}`;
      const last = next[0] === "new" ? ["full", way.nextFull] : ["new", way.nextNew];
      const then = `Next ${last[0]} moon: ${clock(last[1])}, ${longAD(dayOf(last[1]))}`;
      const far = `${Math.round(way.distance).toLocaleString("en")} km away`;
      if (notes.textContent !== about + then + far) notes.replaceChildren(el("p", {}, about), el("p", {}, then), el("p", {}, far));
    }

    if (head.textContent !== text) head.textContent = text;
  }

  function sunNotes() {
    const { summer, winter } = solstices(day);

    const notes = [
      [day - 1, "the day before"],
      [winter, `on the shortest day, ${winter && longAD(winter)}`],
      [summer, `on the longest day, ${summer && longAD(summer)}`],
    ];

    return notes.filter(([other]) => other !== undefined).map(([other, name]) => el("p", {}, compared(day, other, name)));
  }

  // A picture of the moon is needed only when its light has changed.
  let [faceOf, facePicture] = [null, ""];

  function moonFace(moment) {
    const look = Math.round(moon(moment).elongation);
    if (faceOf !== look) [faceOf, facePicture] = [look, face(48, look).toDataURL()];
    return facePicture;
  }

  ready.then(() => {
    faceOf = null;
    move();
  });

  // The mouse and the arrow keys look at another time.
  const look = (e) => {
    const part = Math.max(0, Math.min(0.9999, (e.clientX - plot.getBoundingClientRect().left) / width));
    looked = midnight(day) + Math.floor(part * 1440) * 60000;
    move();
  };

  const back = () => {
    looked = null;
    move();
  };

  plot.addEventListener("pointermove", look);
  plot.addEventListener("pointerdown", look);
  plot.addEventListener("pointerleave", back);

  slider.addEventListener("input", () => {
    looked = midnight(day) + slider.value * 60000;
    move();
  });

  slider.addEventListener("blur", back);

  new ResizeObserver(([x]) => {
    const next = Math.round(x.contentRect.width);
    if (next === width || !next) return;
    width = next;
    if (day !== null) draw();
  }).observe(plot);

  return (next, isLive) => {
    const key = `${next}-${isLive}`;
    [day, live] = [next, isLive];
    if (drawn !== key) looked = null;
    if (width && drawn !== key) {
      drawn = key;
      draw();
    } else move();
  };
}
