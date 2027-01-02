/** What the patro prints on a day. festivals.json has the rules, the days are calculated from the sun and the moon. */
import { CALENDARS } from "../picker.js";
import { isOfficial } from "./calendar.js";
import { SKY, festivalDay } from "./panchang.js";

const { BS, AD } = CALENDARS;

/** The 1st of a BS month: the official one, and that of the sky before 1975 and after 2100. */
function first(y, m) {
  if (m > 12) return first(y + 1, 1);
  return (y >= BS.min && y <= BS.max ? BS : SKY).serial(y, m, 1);
}

/**
 * `rules` is the content of festivals.json. Returns events(day, calendar): [{ en, ne, holiday }].
 * A festival is on the same day in both calendars. Only the sankrantis, which are the 1st of a month, go with the calendar shown.
 */
export function festivals(rules) {
  const years = new Map();
  /** The festivals that belong to a BS year, by day. Those of Chaitra can fall in the next year. */
  function ofYear(y) {
    if (!years.has(y)) {
      const days = new Map();
      for (const [month, tithi, hour, en, ne, holiday] of rules.tithi) {
        const published = rules.published.find((x) => x[0] === y && x[1] === en);
        const day = published ? published[2] : festivalDay(first(y, month), tithi, hour);
        days.set(day, [...(days.get(day) || []), { en, ne, holiday }]);
      }
      years.set(y, days);
    }
    return years.get(y);
  }

  return (day, calendar = BS) => {
    const shown = calendar.parts(day);
    const law = isOfficial(day) ? BS.parts(day) : shown;
    const ad = AD.parts(day);
    const fixed = [
      ...rules.bs.filter(([m, d, since]) => [d === 1 ? shown : law].some((x) => x.m === m && x.d === d && x.y >= since)),
      ...rules.ad.filter(([m, d, since]) => ad.m === m && ad.d === d && law.y >= since),
    ];
    const all = [...fixed.map(([, , , en, ne, holiday]) => ({ en, ne, holiday })), ...(ofYear(law.y - 1).get(day) || []), ...(ofYear(law.y).get(day) || [])];
    return [...all.filter((x) => x.holiday), ...all.filter((x) => !x.holiday)];
  };
}
