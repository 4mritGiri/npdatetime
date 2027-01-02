/** Night Desk: the chosen date in a bar on every page. */
import { CALENDARS, fiscalQuarter, fiscalYear, iso } from "../picker.js";
import { WEEKDAYS, chosenDay, el, weekday } from "./calendar.js";
import { tithi } from "./tithi.js";

let box = null;

export function drawBar(into = box) {
  box = into;
  if (!box) return;
  const day = chosenDay();
  const { y, m, d } = CALENDARS.AD.parts(day);
  const year = fiscalYear(day);
  const facts = [["BS", iso(day, "BS")], ["AD", iso(day, "AD")], ["", WEEKDAYS[weekday(day)]], ["FY", `${year}/${String((year + 1) % 100).padStart(2, "0")} Q${fiscalQuarter(day)}`], ["Tithi", tithi(y, m, d).en]];
  box.replaceChildren(...facts.map(([name, value]) => el("span", {}, name ? `${name} ` : "", el("b", {}, value))));
}
document.addEventListener("np-day", () => drawBar());
