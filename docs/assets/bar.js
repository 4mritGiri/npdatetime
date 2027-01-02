/** Night Desk: the chosen date in a bar on every page. */

import { fiscalQuarter, fiscalYear, iso } from "../picker.js";
import { WEEKDAYS, el, isOfficial, keptDay, longAD, weekday } from "./calendar.js";
import { sun, tithi } from "./panchang.js";

let box = null;

export function drawBar(into = box) {
  box = into;
  if (!box) return;
  const day = keptDay();
  const [sunrise, sunset] = sun(day);

  const facts = [
    ["", WEEKDAYS[weekday(day)]],
    ["Tithi", tithi(day).name],
    ["Kathmandu sun", `${sunrise} – ${sunset}`],
  ];

  if (isOfficial(day)) {
    const year = fiscalYear(day);
    facts.unshift(["BS", iso(day, "BS")], ["AD", iso(day, "AD")]);
    facts.splice(3, 0, ["FY", `${year}/${String((year + 1) % 100).padStart(2, "0")} Q${fiscalQuarter(day)}`]);
  } else facts.unshift(["AD", longAD(day)]);
  box.replaceChildren(...facts.map(([name, value]) => el("span", {}, name ? `${name} ` : "", el("b", {}, value))));
}

document.addEventListener("np-day", () => drawBar());
