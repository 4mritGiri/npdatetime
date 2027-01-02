//! Holidays and festivals of Nepal, calculated for any year
//!
//! Most follow the moon. Such a festival belongs to a lunar month, not to a BS month, so it moves
//! by up to a month from year to year. Its lunar month is the one, from new moon to new moon, that
//! holds the morning of the 1st of a given BS month; that rule also passes over leap months. The
//! festival is on the day on which its tithi is there at a set hour.
//!
//! The government's calendar committee has the last word, and when a tithi changes close to that
//! hour it may choose the neighbouring day. The holidays of 2075-2083 were compared with published
//! calendars and the days that differ are in `PUBLISHED`; the other festivals were compared for
//! 2083. Treat later years as a forecast until they are announced.

use crate::astronomical::calendar::SolarMonthCalculator;
use crate::astronomical::core::JulianDay;
use crate::astronomical::core::constants::SYNODIC_MONTH;
use crate::astronomical::core::time::{npt_to_utc, utc_to_npt};
use crate::astronomical::fields::{Fields, Value};
use crate::astronomical::panchang::{Angle, Name};
use crate::core::date::{days_to_gregorian, gregorian_to_days};
use crate::core::error::{NpdatetimeError, Result};

/// A holiday or festival of a year
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct Festival {
    pub name: Name,
    /// A national holiday. The others are marked in a patro, and some are holidays in a region.
    pub holiday: bool,
    /// Year, month and day in the calendar that was asked for
    pub bs: (i32, u8, u8),
    /// Year, month and day
    pub ad: (i32, u8, u8),
}

impl Festival {
    /// Every value with its name, as the bindings give it
    pub fn fields(&self) -> Fields {
        vec![
            ("name", Value::Text(self.name.en)),
            ("name_np", Value::Text(self.name.np)),
            ("holiday", Value::Flag(self.holiday)),
            ("bs", Value::Date(self.bs.0, self.bs.1, self.bs.2)),
            ("ad", Value::Date(self.ad.0, self.ad.1, self.ad.2)),
        ]
    }
}

/// The calendar whose year is asked for
#[derive(Debug, Clone, Copy, PartialEq, Eq, Default)]
pub enum BsYear {
    /// The published one. Years outside its table are astronomical.
    #[default]
    Official,
    /// Each month begins on the day of its sankranti
    Astronomical,
}

struct Rule {
    /// The BS month that begins in the lunar month. 13 is the next Baisakh.
    month: usize,
    /// 1-15 are Shukla 1 to Purnima, 16-30 are Krishna 1 to Aunsi
    tithi: u8,
    /// When the tithi must be there. 6 is sunrise and 24 the midnight that ends the day.
    hour: f64,
    name: Name,
    holiday: bool,
}

const fn rule(
    (month, tithi, hour): (usize, u8, u8),
    en: &'static str,
    np: &'static str,
    holiday: bool,
) -> Rule {
    Rule {
        month,
        tithi,
        hour: hour as f64,
        name: Name { en, np },
        holiday,
    }
}

#[rustfmt::skip]
const RULES: [Rule; 37] = [
    rule((2, 15, 6), "Buddha Jayanti", "बुद्ध जयन्ती", true),
    rule((5, 15, 6), "Janai Purnima", "जनै पूर्णिमा", true),
    rule((5, 16, 8), "Gai Jatra", "गाई जात्रा", true),
    rule((5, 23, 18), "Krishna Janmashtami", "कृष्ण जन्माष्टमी", true),
    rule((5, 30, 6), "Kushe Aushi (Father's Day)", "कुशे औंशी (बुबाको मुख हेर्ने दिन)", true),
    rule((6, 3, 4), "Haritalika Teej", "हरितालिका तीज", true),
    rule((6, 5, 14), "Rishi Panchami", "ऋषि पञ्चमी", true),
    rule((6, 14, 6), "Indra Jatra", "इन्द्र जात्रा", true),
    rule((7, 1, 6), "Dashain (Ghatasthapana)", "दशैं (घटस्थापना)", true),
    rule((7, 7, 7), "Phulpati", "फूलपाती", true),
    rule((7, 8, 6), "Maha Ashtami", "महाष्टमी", true),
    rule((7, 9, 6), "Maha Nawami", "महानवमी", true),
    rule((7, 10, 11), "Vijaya Dashami", "विजया दशमी", true),
    rule((7, 15, 22), "Kojagrat Purnima", "कोजाग्रत पूर्णिमा", true),
    rule((7, 30, 18), "Tihar (Laxmi Puja)", "तिहार (लक्ष्मी पूजा)", true),
    rule((8, 1, 12), "Tihar (Mha Puja)", "तिहार (म्ह पूजा)", true),
    rule((8, 2, 9), "Tihar (Bhai Tika)", "तिहार (भाई टीका)", true),
    rule((8, 6, 7), "Chhath", "छठ", true),
    rule((11, 5, 6), "Shree Panchami", "श्रीपञ्चमी (सरस्वती पूजा)", true),
    rule((11, 29, 24), "Shivaratri", "शिवरात्रि", true),
    rule((12, 15, 18), "Fagu Purnima (Holi)", "फागु पूर्णिमा (होली)", true),
    rule((13, 8, 6), "Chaitra Dashain", "चैत्र दशैं", true),
    rule((13, 9, 6), "Ram Nawami", "राम नवमी", true),
    rule((1, 30, 6), "Mata Tirtha Aunsi (Mother's Day)", "मातातीर्थ औंसी (आमाको मुख हेर्ने दिन)", false),
    rule((2, 3, 6), "Akshaya Tritiya", "अक्षय तृतीया", false),
    rule((4, 11, 6), "Harishayani Ekadashi", "हरिशयनी एकादशी", false),
    rule((4, 15, 6), "Guru Purnima", "गुरु पूर्णिमा", false),
    rule((5, 5, 6), "Naag Panchami", "नाग पञ्चमी", false),
    rule((7, 28, 6), "Kaag Tihar", "काग तिहार", false),
    rule((7, 29, 6), "Kukur Tihar", "कुकुर तिहार", false),
    rule((8, 11, 12), "Haribodhini Ekadashi", "हरिबोधिनी एकादशी", false),
    rule((8, 29, 6), "Bala Chaturdashi", "बाला चतुर्दशी", false),
    rule((9, 5, 6), "Vivah Panchami", "विवाह पञ्चमी", false),
    rule((9, 15, 6), "Yomari Punhi", "योमरी पुन्ही", false),
    rule((11, 1, 6), "Sonam Lhosar", "सोनाम ल्होसार", false),
    rule((12, 1, 6), "Gyalpo Lhosar", "ग्याल्पो ल्होसार", false),
    rule((12, 30, 6), "Ghode Jatra", "घोडे जात्रा", false),
];

struct Fixed {
    month: u8,
    day: u8,
    /// The first BS year that has it
    since: i32,
    name: Name,
    holiday: bool,
}

const fn fixed(
    (month, day, since): (u8, u8, i32),
    en: &'static str,
    np: &'static str,
    holiday: bool,
) -> Fixed {
    Fixed {
        month,
        day,
        since,
        name: Name { en, np },
        holiday,
    }
}

/// On the same BS date each year
#[rustfmt::skip]
const FIXED_BS: [Fixed; 10] = [
    fixed((1, 1, 0), "New Year", "नयाँ वर्ष", true),
    fixed((6, 3, 2072), "Constitution Day", "संविधान दिवस", true),
    fixed((10, 1, 0), "Maghe Sankranti", "माघे सक्रान्ति", true),
    fixed((2, 15, 2065), "Republic Day", "गणतन्त्र दिवस", false),
    fixed((3, 15, 0), "Asar 15 (Ropain)", "असार १५ (रोपाइँ)", false),
    fixed((4, 1, 0), "Saune Sankranti", "साउने सक्रान्ति", false),
    fixed((9, 15, 0), "Tamu Lhosar", "तमु ल्होसार", false),
    fixed((9, 27, 1975), "Prithvi Jayanti", "पृथ्वी जयन्ती", false),
    fixed((10, 16, 2012), "Martyrs' Day", "शहीद दिवस", false),
    fixed((11, 7, 2008), "Democracy Day", "प्रजातन्त्र दिवस", false),
];

/// On the same AD date each year
#[rustfmt::skip]
const FIXED_AD: [Fixed; 3] = [
    fixed((5, 1, 1947), "Labour Day", "श्रम दिवस", true),
    fixed((3, 8, 2035), "Women's Day", "नारी दिवस", false),
    fixed((12, 25, 1975), "Christmas", "क्रिसमस", false),
];

/// (BS year, name, AD date), where the published day is not the calculated one
const PUBLISHED: [(i32, &str, (i32, u8, u8)); 6] = [
    (2075, "Krishna Janmashtami", (2018, 9, 2)),
    (2075, "Ram Nawami", (2019, 4, 13)),
    (2076, "Indra Jatra", (2019, 9, 13)),
    (2077, "Vijaya Dashami", (2020, 10, 26)),
    (2081, "Maha Nawami", (2024, 10, 11)),
    (2083, "Maha Ashtami", (2026, 10, 18)),
];

/// The day on which each month of a year begins, and the next year
type Starts = [i64; 13];

/// The holidays and festivals of a BS year, in the order of their days. For the years 1 to 9999.
///
/// # Examples
/// ```
/// use npdatetime::astronomical::{BsYear, festivals};
///
/// let year = festivals(2083, BsYear::Official)?;
/// let tika = year.iter().find(|x| x.name.en == "Tihar (Bhai Tika)").unwrap();
/// assert_eq!(tika.ad, (2026, 11, 11));
/// # Ok::<(), npdatetime::NpdatetimeError>(())
/// ```
pub fn festivals(bs_year: i32, calendar: BsYear) -> Result<Vec<Festival>> {
    if !(1..=9999).contains(&bs_year) {
        return Err(NpdatetimeError::OutOfRange(format!(
            "Festivals are for the BS years 1 to 9999, got {bs_year}"
        )));
    }
    let official = official_starts(bs_year)?;
    let shown = match calendar {
        BsYear::Official => official,
        BsYear::Astronomical => sky_starts(bs_year)?,
    };

    let mut found: Vec<(i64, bool, Name)> = Vec::new();
    for x in FIXED_BS.iter().filter(|x| bs_year >= x.since) {
        // A sankranti goes with the calendar. A national day is an official date.
        let starts = if x.day == 1 { &shown } else { &official };
        let day = starts[x.month as usize - 1] + i64::from(x.day) - 1;
        found.push((day, x.holiday, x.name));
    }
    let (ad_year, _, _) = days_to_gregorian(shown[0]);
    for x in FIXED_AD.iter().filter(|x| bs_year >= x.since) {
        for year in [ad_year, ad_year + 1] {
            found.push((gregorian_to_days(year, x.month, x.day), x.holiday, x.name));
        }
    }
    // Those of Chaitra can fall in the next BS year
    found.extend(moon_festivals(bs_year - 1, &official_starts(bs_year - 1)?));
    found.extend(moon_festivals(bs_year, &official));

    found.retain(|&(day, ..)| (shown[0]..shown[12]).contains(&day));
    found.sort_by_key(|&(day, holiday, _)| (day, !holiday));
    Ok(found
        .into_iter()
        .map(|(day, holiday, name)| {
            let month = shown.partition_point(|&start| start <= day);
            Festival {
                name,
                holiday,
                bs: (bs_year, month as u8, (day - shown[month - 1] + 1) as u8),
                ad: days_to_gregorian(day),
            }
        })
        .collect())
}

fn sky_starts(year: i32) -> Result<Starts> {
    SolarMonthCalculator::month_starts(year).map_err(NpdatetimeError::CalculationError)
}

/// The published month starts, or those of the sky for a year without them
fn official_starts(year: i32) -> Result<Starts> {
    #[cfg(feature = "lookup-tables")]
    {
        let calendar = crate::lookup::calendar();
        let epoch = crate::core::date::epoch_day();
        if let Some(months) = calendar.months(year)
            && let Some(first) = calendar.year_start(year)
        {
            let mut starts = [epoch + first; 13];
            for (i, &length) in months.iter().enumerate() {
                starts[i + 1] = starts[i] + i64::from(length);
            }
            return Ok(starts);
        }
    }
    sky_starts(year)
}

fn moon_festivals(year: i32, starts: &Starts) -> impl Iterator<Item = (i64, bool, Name)> {
    RULES.iter().map(move |rule| {
        let published = PUBLISHED
            .iter()
            .find(|x| x.0 == year && x.1 == rule.name.en);
        let day = match published {
            Some((_, _, (y, m, d))) => gregorian_to_days(*y, *m, *d),
            None => tithi_day(starts[rule.month - 1], rule.tithi, rule.hour),
        };
        (day, rule.holiday, rule.name)
    })
}

/// The day on which a tithi is there at `hour`, in the lunar month of the morning of `first`
fn tithi_day(first: i64, tithi: u8, hour: f64) -> i64 {
    let at = |day: i64, hour: f64| npt_to_utc(JulianDay::from_day(day, hour));
    let new_moon = Angle::new_moon_before(at(first, 8.0));
    let length = SYNODIC_MONTH / 30.0;
    let index = f64::from(tithi);
    let begins = Angle::Elongation.when(
        (index - 1.0) * 12.0,
        new_moon.add_days((index - 1.0) * length),
    );
    let ends = Angle::Elongation.when(index * 12.0, begins.add_days(length));
    let day = utc_to_npt(begins).day();
    // A short tithi can miss that hour on both days: take the day on which it begins
    (day - 1..=day + 1)
        .find(|&x| (begins..ends).contains(&at(x, hour)))
        .unwrap_or(day)
}

#[cfg(test)]
mod tests {
    use super::*;

    fn day_of(year: i32, calendar: BsYear, name: &str) -> (u8, u8) {
        let all = festivals(year, calendar).unwrap();
        let found: Vec<_> = all.iter().filter(|x| x.name.en == name).collect();
        assert_eq!(found.len(), 1, "{name} {year}");
        (found[0].bs.1, found[0].bs.2)
    }

    #[test]
    #[cfg(feature = "lookup-tables")]
    fn test_published_days_of_2083() {
        for (name, expected) in [
            ("Mata Tirtha Aunsi (Mother's Day)", (1, 4)),
            ("Akshaya Tritiya", (1, 7)),
            ("Harishayani Ekadashi", (4, 9)),
            ("Guru Purnima", (4, 13)),
            ("Naag Panchami", (5, 1)),
            ("Maha Ashtami", (7, 1)),
            ("Kaag Tihar", (7, 21)),
            ("Kukur Tihar", (7, 22)),
            ("Tihar (Bhai Tika)", (7, 25)),
            ("Haribodhini Ekadashi", (8, 4)),
            ("Bala Chaturdashi", (8, 21)),
            ("Vivah Panchami", (8, 28)),
            ("Yomari Punhi", (9, 9)),
            ("Sonam Lhosar", (10, 24)),
            ("Gyalpo Lhosar", (11, 25)),
            ("Ghode Jatra", (12, 23)),
        ] {
            assert_eq!(day_of(2083, BsYear::Official, name), expected, "{name}");
        }
    }

    #[test]
    fn test_every_year_has_dashain_in_autumn() {
        for year in [1, 500, 1974, 1975, 2026, 2100, 2101, 5000, 9999] {
            for calendar in [BsYear::Official, BsYear::Astronomical] {
                let (month, _) = day_of(year, calendar, "Vijaya Dashami");
                assert!((6..=7).contains(&month), "{year}");
                let all = festivals(year, calendar).unwrap();
                assert!(all.windows(2).all(|x| x[0].bs <= x[1].bs));
                assert_eq!(all[0].bs, (year, 1, 1));
            }
        }
        assert!(festivals(0, BsYear::Official).is_err());
    }

    #[test]
    fn test_a_festival_is_on_one_day_in_both_calendars() {
        let days = |calendar| -> Vec<_> {
            let mut all = festivals(2083, calendar).unwrap();
            all.retain(|x| RULES.iter().any(|rule| rule.name == x.name));
            all.iter().map(|x| (x.name.en, x.ad)).collect()
        };
        assert_eq!(days(BsYear::Official), days(BsYear::Astronomical));
    }

    #[test]
    fn test_national_days_begin_when_they_were_made() {
        let has = |year, name: &str| {
            let all = festivals(year, BsYear::Official).unwrap();
            all.iter().any(|x| x.name.en == name)
        };
        assert!(!has(2071, "Constitution Day") && has(2072, "Constitution Day"));
        assert!(!has(2064, "Republic Day") && has(2065, "Republic Day"));
    }
}
