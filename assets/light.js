/** The light of a day and the words for it, for the patro and the sky page. */

import { el } from "./calendar.js";
import { WINDS } from "./moon.js";
import { dayOf, midnight, moon, seasons, sunDay } from "./panchang.js";

const MINUTE = 60000;

/** "10 h 25 min", with seconds or without. */
export function length(ms, seconds) {
  const all = Math.round(Math.abs(ms) / (seconds ? 1000 : MINUTE)) * (seconds ? 1 : 60);
  const parts = [[Math.floor(all / 3600), "h"], [Math.floor(all / 60) % 60, "min"], ...(seconds ? [[all % 60, "s"]] : [])].filter(([x]) => x);
  return parts.map(([x, unit]) => `${x} ${unit}`).join(" ") || (seconds ? "0 s" : "0 min");
}

export const wind = (azimuth) => WINDS[Math.round(azimuth / 45) % 8];

export const arrow = (azimuth) => {
  const node = el("i", { className: "np-arrow", ariaHidden: "true" }, "↑");
  node.style.transform = `rotate(${azimuth}deg)`;
  return node;
};

const SVG = "http://www.w3.org/2000/svg";

export const shape = (name, attributes, ...children) => {
  const node = document.createElementNS(SVG, name);
  for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, value);
  node.append(...children);
  return node;
};

/* ---- the light of a day ---- */
// From the night to the day. The chart, its words and the list have the same colours, --np-light-0 to 4 in site.css.
export const STAGES = ["Night", "Astronomical twilight", "Nautical twilight", "Civil twilight", "Daylight"];

/** When each light of a day begins: [[moment, stage], …], from one midnight to the next. */
export function lights(day) {
  const x = sunDay(day);
  return [
    [midnight(day), 0],
    [x.astronomicalDawn, 1],
    [x.nauticalDawn, 2],
    [x.civilDawn, 3],
    [x.sunrise, 4],
    [x.sunset, 3],
    [x.civilDusk, 2],
    [x.nauticalDusk, 1],
    [x.astronomicalDusk, 0],
    [midnight(day + 1), 0],
  ];
}

export const lightAt = (moment) => lights(dayOf(moment)).findLast(([from]) => from <= moment)?.[1] ?? 0;
export const daylight = (day) => sunDay(day).sunset - sunDay(day).sunrise;

/** When the moon is highest on a day, or null: about once a month it is not. */
export function highest(at) {
  let way = moon(midnight(at));
  if (way.highest < midnight(at)) way = moon(way.set + MINUTE);
  return way.highest < midnight(at + 1) ? way.highest : null;
}

/** The last solstices before a day: { summer, winter }. At the ends of the calendar there can be none. */
export function solstices(day) {
  const year = new Date(day * 86400000).getUTCFullYear();

  const last = (k) =>
    [year - 1, year]
      .filter((y) => y >= -55 && y <= 9998)
      .map((y) => dayOf(seasons(y)[k].at))
      .findLast((at) => at <= day);

  return { summer: last(1), winter: last(3) };
}

/** "25 s longer than yesterday" */
export function compared(day, other, name) {
  const more = daylight(day) - daylight(other);
  return Math.abs(more) < 500 ? `As long as ${name}` : `${length(more, true)} ${more > 0 ? "longer" : "shorter"} than ${name}`;
}

/** A photo of the "sun", the "earth" or the "full-moon" from NASA. */
export const photo = (name) => new URL(`./${name}.webp`, import.meta.url).href;
