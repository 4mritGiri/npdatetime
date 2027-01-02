//! The panchang of a day in Kathmandu: what a Nepali patro prints about the sun and the moon
//!
//! Everything is calculated, for any year. From 1918 to 2044 the times are within about two
//! minutes of the Swiss Ephemeris. Far from today they can be off by many minutes, because the
//! turning of the Earth was not measured then ([`utc_to_dynamical`]).

use crate::astronomical::calendar::BsDate;
use crate::astronomical::core::time::{get_ayanamsha, npt_to_utc, utc_to_dynamical};
use crate::astronomical::core::{JulianDay, constants::*};
use crate::astronomical::fields::{Fields, Value};
use crate::astronomical::lunar::{Elp2000Calculator, TithiCalculator};
use crate::astronomical::solar::position::SolarCalculator;
use crate::astronomical::solar::sankranti::SankrantiFinder;
use crate::astronomical::solar::sunrise::{obliquity, sun_times};
use crate::core::date::{days_to_gregorian, gregorian_days_in_month, gregorian_to_days};
use crate::core::error::{NpdatetimeError, Result};

/// A name in English letters and in Nepali
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct Name {
    pub en: &'static str,
    pub np: &'static str,
}

const fn name(en: &'static str, np: &'static str) -> Name {
    Name { en, np }
}

const TITHIS: [Name; 30] = [
    name("Shukla Pratipada", "प्रतिपदा"),
    name("Shukla Dwitiya", "द्वितीया"),
    name("Shukla Tritiya", "तृतीया"),
    name("Shukla Chaturthi", "चतुर्थी"),
    name("Shukla Panchami", "पञ्चमी"),
    name("Shukla Shashthi", "षष्ठी"),
    name("Shukla Saptami", "सप्तमी"),
    name("Shukla Ashtami", "अष्टमी"),
    name("Shukla Navami", "नवमी"),
    name("Shukla Dashami", "दशमी"),
    name("Shukla Ekadashi", "एकादशी"),
    name("Shukla Dwadashi", "द्वादशी"),
    name("Shukla Trayodashi", "त्रयोदशी"),
    name("Shukla Chaturdashi", "चतुर्दशी"),
    name("Purnima", "पूर्णिमा"),
    name("Krishna Pratipada", "प्रतिपदा"),
    name("Krishna Dwitiya", "द्वितीया"),
    name("Krishna Tritiya", "तृतीया"),
    name("Krishna Chaturthi", "चतुर्थी"),
    name("Krishna Panchami", "पञ्चमी"),
    name("Krishna Shashthi", "षष्ठी"),
    name("Krishna Saptami", "सप्तमी"),
    name("Krishna Ashtami", "अष्टमी"),
    name("Krishna Navami", "नवमी"),
    name("Krishna Dashami", "दशमी"),
    name("Krishna Ekadashi", "एकादशी"),
    name("Krishna Dwadashi", "द्वादशी"),
    name("Krishna Trayodashi", "त्रयोदशी"),
    name("Krishna Chaturdashi", "चतुर्दशी"),
    name("Aunsi", "औंसी"),
];
const NAKSHATRAS: [Name; 27] = [
    name("Ashwini", "अश्विनी"),
    name("Bharani", "भरणी"),
    name("Krittika", "कृत्तिका"),
    name("Rohini", "रोहिणी"),
    name("Mrigashira", "मृगशिरा"),
    name("Ardra", "आर्द्रा"),
    name("Punarvasu", "पुनर्वसु"),
    name("Pushya", "पुष्य"),
    name("Ashlesha", "आश्लेषा"),
    name("Magha", "मघा"),
    name("Purva Phalguni", "पूर्वाफाल्गुनी"),
    name("Uttara Phalguni", "उत्तराफाल्गुनी"),
    name("Hasta", "हस्त"),
    name("Chitra", "चित्रा"),
    name("Swati", "स्वाती"),
    name("Vishakha", "विशाखा"),
    name("Anuradha", "अनुराधा"),
    name("Jyeshtha", "ज्येष्ठा"),
    name("Mula", "मूल"),
    name("Purva Ashadha", "पूर्वाषाढा"),
    name("Uttara Ashadha", "उत्तराषाढा"),
    name("Shravana", "श्रवण"),
    name("Dhanishtha", "धनिष्ठा"),
    name("Shatabhisha", "शतभिषा"),
    name("Purva Bhadrapada", "पूर्वाभाद्रपदा"),
    name("Uttara Bhadrapada", "उत्तराभाद्रपदा"),
    name("Revati", "रेवती"),
];
const YOGAS: [Name; 27] = [
    name("Vishkambha", "विष्कम्भ"),
    name("Priti", "प्रीति"),
    name("Ayushman", "आयुष्मान्"),
    name("Saubhagya", "सौभाग्य"),
    name("Shobhana", "शोभन"),
    name("Atiganda", "अतिगण्ड"),
    name("Sukarma", "सुकर्मा"),
    name("Dhriti", "धृति"),
    name("Shula", "शूल"),
    name("Ganda", "गण्ड"),
    name("Vriddhi", "वृद्धि"),
    name("Dhruva", "ध्रुव"),
    name("Vyaghata", "व्याघात"),
    name("Harshana", "हर्षण"),
    name("Vajra", "वज्र"),
    name("Siddhi", "सिद्धि"),
    name("Vyatipata", "व्यतीपात"),
    name("Variyana", "वरीयान्"),
    name("Parigha", "परिघ"),
    name("Shiva", "शिव"),
    name("Siddha", "सिद्ध"),
    name("Sadhya", "साध्य"),
    name("Shubha", "शुभ"),
    name("Shukla", "शुक्ल"),
    name("Brahma", "ब्रह्म"),
    name("Indra", "इन्द्र"),
    name("Vaidhriti", "वैधृति"),
];
/// Seven that come round eight times in a lunar month, then four that come once
const KARANAS: [Name; 11] = [
    name("Bava", "बव"),
    name("Balava", "बालव"),
    name("Kaulava", "कौलव"),
    name("Taitila", "तैतिल"),
    name("Gara", "गर"),
    name("Vanija", "वणिज"),
    name("Vishti", "विष्टि"),
    name("Shakuni", "शकुनि"),
    name("Chatushpada", "चतुष्पद"),
    name("Naga", "नाग"),
    name("Kimstughna", "किंस्तुघ्न"),
];
const RASHIS: [Name; 12] = [
    name("Mesh", "मेष"),
    name("Vrisha", "वृष"),
    name("Mithun", "मिथुन"),
    name("Karkat", "कर्कट"),
    name("Simha", "सिंह"),
    name("Kanya", "कन्या"),
    name("Tula", "तुला"),
    name("Vrishchik", "वृश्चिक"),
    name("Dhanu", "धनु"),
    name("Makar", "मकर"),
    name("Kumbha", "कुम्भ"),
    name("Meen", "मीन"),
];
const RITUS: [Name; 6] = [
    name("Basanta", "वसन्त"),
    name("Grishma", "ग्रीष्म"),
    name("Barsha", "वर्षा"),
    name("Sharad", "शरद्"),
    name("Hemanta", "हेमन्त"),
    name("Shishir", "शिशिर"),
];
/// A lunar month has the name of the solar month that ends in it, so the one of the Mesh sankranti is Chaitra
const LUNAR_MONTHS: [Name; 12] = [
    name("Chaitra", "चैत्र"),
    name("Baisakh", "वैशाख"),
    name("Jestha", "ज्येष्ठ"),
    name("Ashadh", "आषाढ"),
    name("Shrawan", "श्रावण"),
    name("Bhadra", "भाद्र"),
    name("Ashwin", "आश्विन"),
    name("Kartik", "कार्तिक"),
    name("Mangsir", "मार्गशीर्ष"),
    name("Poush", "पौष"),
    name("Magh", "माघ"),
    name("Falgun", "फाल्गुन"),
];

/// The choghadiya in the order of the day, and whether work begun in it is said to go well.
/// A night goes through them backwards, by twos.
const CHOGHADIYAS: [(Name, bool); 7] = [
    (name("Udveg", "उद्वेग"), false),
    (name("Char", "चर"), false),
    (name("Labh", "लाभ"), true),
    (name("Amrit", "अमृत"), true),
    (name("Kaal", "काल"), false),
    (name("Shubh", "शुभ"), true),
    (name("Rog", "रोग"), false),
];
/// The days of the new, half and full moon, each followed by the days until the next
const MOON_PHASES: [Name; 8] = [
    name("New moon", "औंसी"),
    name("Waxing crescent", "बढ्दो अर्धचन्द्र"),
    name("First quarter", "पहिलो चौथाइ"),
    name("Waxing gibbous", "बढ्दो चन्द्र"),
    name("Full moon", "पूर्णिमा"),
    name("Waning gibbous", "घट्दो चन्द्र"),
    name("Last quarter", "अन्तिम चौथाइ"),
    name("Waning crescent", "घट्दो अर्धचन्द्र"),
];

/// The angles that a panchang divides. They only ever grow.
#[derive(Debug, Clone, Copy)]
pub(crate) enum Angle {
    /// From the sun to the moon: tithi and karana
    Elongation,
    /// The moon among the stars: nakshatra and rashi
    Moon,
    /// The sun and the moon among the stars, added up: yoga
    Sum,
}

fn sun_among_stars(jd: JulianDay) -> f64 {
    let jd = utc_to_dynamical(jd);
    (SolarCalculator::apparent_longitude(jd) - get_ayanamsha(jd)).rem_euclid(FULL_CIRCLE)
}

impl Angle {
    fn at(self, jd: JulianDay) -> f64 {
        let moon = |jd: JulianDay| {
            let jd = utc_to_dynamical(jd);
            Elp2000Calculator::apparent_longitude(jd) - get_ayanamsha(jd)
        };
        match self {
            Angle::Elongation => TithiCalculator::get_tithi(jd).elongation,
            Angle::Moon => moon(jd).rem_euclid(FULL_CIRCLE),
            Angle::Sum => (moon(jd) + sun_among_stars(jd)).rem_euclid(FULL_CIRCLE),
        }
    }

    /// Degrees in a day, on average
    fn speed(self) -> f64 {
        match self {
            Angle::Elongation => 12.1907,
            Angle::Moon => 13.1764,
            Angle::Sum => 14.162,
        }
    }

    /// The moment nearest to `near` at which the angle is `target`
    pub(crate) fn when(self, target: f64, near: JulianDay) -> JulianDay {
        let mut jd = near;
        for _ in 0..40 {
            let left = (target - self.at(jd) + 180.0).rem_euclid(FULL_CIRCLE) - 180.0;
            let step = left / self.speed();
            jd = jd.add_days(step);
            if step.abs() < 1e-6 {
                break;
            }
        }
        jd
    }

    /// The new moon that begins the lunar month of `jd`
    pub(crate) fn new_moon_before(jd: JulianDay) -> JulianDay {
        let back = Angle::Elongation.at(jd) / Angle::Elongation.speed();
        Angle::Elongation.when(0.0, jd.add_days(-back))
    }

    /// What is there between two moments, of a circle of `count` equal parts
    fn parts(self, count: u8, from: JulianDay, to: JulianDay, names: fn(u8) -> Name) -> Vec<Part> {
        let size = FULL_CIRCLE / f64::from(count);
        let angle = self.at(from);
        let mut index = ((angle / size) as u8).min(count - 1);
        let back = (angle - f64::from(index) * size) / self.speed();
        let mut start = self.when(f64::from(index) * size, from.add_days(-back));
        let mut parts = Vec::with_capacity(3);
        while start < to {
            let next = (index + 1) % count;
            let end = self.when(f64::from(next) * size, start.add_days(size / self.speed()));
            parts.push(Part {
                index: index + 1,
                name: names(index),
                start,
                end,
            });
            (index, start) = (next, end);
        }
        parts
    }
}

/// A tithi, nakshatra, yoga, karana or rashi with the time in which it is there
#[derive(Debug, Clone, Copy, PartialEq)]
pub struct Part {
    /// From 1: tithis to 30, nakshatras and yogas to 27, karanas to 60, rashis to 12
    pub index: u8,
    pub name: Name,
    pub start: JulianDay,
    pub end: JulianDay,
}

/// A stretch of time
pub type Period = (JulianDay, JulianDay);

/// One of the eight equal parts of a day or a night
#[derive(Debug, Clone, Copy, PartialEq)]
pub struct Choghadiya {
    pub name: Name,
    /// Amrit, Shubh and Labh. The others are not, though Char is used for journeys.
    pub good: bool,
    pub start: JulianDay,
    pub end: JulianDay,
}

/// The panchang of a day, which lasts from sunrise to the next sunrise. All moments are in UTC.
///
/// # Examples
/// ```
/// use npdatetime::astronomical::Panchang;
///
/// let day = Panchang::of_day(2027, 1, 2)?;
/// assert_eq!(day.tithi[0].name.en, "Krishna Dashami");
/// assert_eq!(day.nakshatra[0].name.np, "स्वाती");
/// # Ok::<(), npdatetime::NpdatetimeError>(())
/// ```
#[derive(Debug, Clone, PartialEq)]
pub struct Panchang {
    /// The day in the astronomical calendar
    pub bs: BsDate,
    pub sunrise: JulianDay,
    pub sunset: JulianDay,
    /// About once a month the moon does not rise between midnight and midnight
    pub moonrise: Option<JulianDay>,
    pub moonset: Option<JulianDay>,
    /// How much of the moon is lit at sunrise, from 0 to 100
    pub moon_lit: u8,
    /// The moon is new, half or full on the day, until the next sunrise, on which it is exactly that
    pub moon_phase: Name,
    /// From the sun to the moon at sunrise, 0 to 360 degrees
    pub elongation: f64,
    /// The first is there at sunrise and gives the day its tithi
    pub tithi: Vec<Part>,
    pub nakshatra: Vec<Part>,
    /// The quarter (pada) of the first nakshatra at sunrise, 1 to 4
    pub nakshatra_quarter: u8,
    pub yoga: Vec<Part>,
    pub karana: Vec<Part>,
    pub moon_rashi: Vec<Part>,
    pub sun_rashi: Name,
    pub paksha: Name,
    /// As in Nepal the month ends at full moon, so the dark half comes first
    pub lunar_month: Name,
    /// A leap month (adhik), one without a sankranti
    pub leap_month: bool,
    /// On the 1st of a month: the rashi that the sun enters, and when
    pub sankranti: Option<(Name, JulianDay)>,
    pub ritu: Name,
    pub ayana: Name,
    /// The years of Nepal Sambat, Shaka Sambat and the Kali era. Below 1 it had not begun.
    pub nepal_sambat: i32,
    pub shaka_sambat: i32,
    pub kali_year: i32,
    pub brahma_muhurta: Period,
    pub abhijit_muhurta: Period,
    pub rahu_kaal: Period,
    pub yamaganda: Period,
    pub gulika_kaal: Period,
    /// From sunrise to sunset
    pub day_choghadiya: [Choghadiya; 8],
    /// From sunset to the next sunrise
    pub night_choghadiya: [Choghadiya; 8],
}

impl Panchang {
    /// The panchang of an AD date. Dates before 1582 are in the Gregorian calendar too.
    pub fn of_day(year: i32, month: u8, day: u8) -> Result<Self> {
        if !(-56..=9999).contains(&year) {
            return Err(NpdatetimeError::OutOfRange(format!(
                "The panchang is for the years -56 to 9999 AD, got {year}"
            )));
        }
        if day < 1 || day > gregorian_days_in_month(year, month) {
            return Err(NpdatetimeError::InvalidDate(format!(
                "{year}-{month}-{day} is not a date"
            )));
        }
        let day = gregorian_to_days(year, month, day);
        let bs = BsDate::from_day(day)?;
        let (sunrise, sunset) = sun_times(day);
        let (next_sunrise, _) = sun_times(day + 1);
        let parts = |angle: Angle, count, names| angle.parts(count, sunrise, next_sunrise, names);

        let elongation = Angle::Elongation.at(sunrise);
        let dark = elongation >= 180.0;
        // From new moon to new moon. Without a sankranti in it, it is a leap month.
        let new_moon = Angle::new_moon_before(sunrise);
        let following = Angle::Elongation.when(0.0, new_moon.add_days(SYNODIC_MONTH));
        let sign = (sun_among_stars(new_moon) / ZODIAC_DEGREES) as usize;
        let leap_month = (sun_among_stars(following) / ZODIAC_DEGREES) as usize == sign;
        let lunar = (sign + 1) % 12;

        let sankranti = if bs.day == 1 {
            let near = JulianDay::from_day(day, 12.0);
            let found = SankrantiFinder::find_sankranti(bs.month - 1, near)
                .map_err(NpdatetimeError::CalculationError)?;
            Some((RASHIS[bs.month as usize - 1], found.julian_day))
        } else {
            None
        };

        let light = sunset.diff_days(&sunrise);
        let night = next_sunrise.diff_days(&sunset);
        // The daylight has eight parts. Which one it is goes by the weekday, from Sunday.
        let eighth = |of_week: [u8; 7]| {
            let n = f64::from(of_week[day.rem_euclid(7) as usize]);
            let at = |n: f64| sunrise.add_days(light * n / 8.0);
            (at(n - 1.0), at(n))
        };
        // Each weekday begins three further on
        let weekday = day.rem_euclid(7) as usize;
        let choghadiyas = |first: usize, step: usize, from: JulianDay, length: f64| {
            std::array::from_fn(|i| {
                let (name, good) = CHOGHADIYAS[(first + 3 * weekday + step * i) % 7];
                let at = |n: usize| from.add_days(length * n as f64 / 8.0);
                Choghadiya {
                    name,
                    good,
                    start: at(i),
                    end: at(i + 1),
                }
            })
        };
        let quarter = (elongation / 90.0) as usize % 4;
        let next_quarter = (Angle::Elongation.at(next_sunrise) / 90.0) as usize % 4;
        let (moonrise, moonset) = moon_times(day);

        Ok(Panchang {
            bs,
            sunrise,
            sunset,
            moonrise,
            moonset,
            moon_lit: (50.0 - 50.0 * (elongation * DEG_TO_RAD).cos()).round() as u8,
            moon_phase: MOON_PHASES[if quarter == next_quarter {
                quarter * 2 + 1
            } else {
                next_quarter * 2
            }],
            elongation,
            tithi: parts(Angle::Elongation, 30, |i| TITHIS[i as usize]),
            nakshatra: parts(Angle::Moon, 27, |i| NAKSHATRAS[i as usize]),
            nakshatra_quarter: (Angle::Moon.at(sunrise) / (FULL_CIRCLE / 108.0)) as u8 % 4 + 1,
            yoga: parts(Angle::Sum, 27, |i| YOGAS[i as usize]),
            karana: parts(Angle::Elongation, 60, karana),
            moon_rashi: parts(Angle::Moon, 12, |i| RASHIS[i as usize]),
            sun_rashi: RASHIS[(sun_among_stars(sunrise) / ZODIAC_DEGREES) as usize % 12],
            paksha: if dark {
                name("Krishna", "कृष्ण")
            } else {
                name("Shukla", "शुक्ल")
            },
            lunar_month: LUNAR_MONTHS[(lunar + usize::from(dark && !leap_month)) % 12],
            leap_month,
            sankranti,
            ritu: RITUS[(bs.month % 12 / 2) as usize],
            ayana: if (4..10).contains(&bs.month) {
                name("Dakshinayana", "दक्षिणायन")
            } else {
                name("Uttarayana", "उत्तरायण")
            },
            // Its year begins with the bright half of Kartik
            nepal_sambat: bs.year - 937 + i32::from(bs.month >= 7 && (lunar >= 7 || lunar == 0)),
            shaka_sambat: bs.year - 135,
            kali_year: bs.year + 3044,
            brahma_muhurta: (
                sunrise.add_days(-night * 2.0 / 15.0),
                sunrise.add_days(-night / 15.0),
            ),
            abhijit_muhurta: (
                sunrise.add_days(light * 7.0 / 15.0),
                sunrise.add_days(light * 8.0 / 15.0),
            ),
            rahu_kaal: eighth([8, 2, 7, 5, 6, 4, 3]),
            yamaganda: eighth([5, 4, 3, 2, 1, 7, 6]),
            gulika_kaal: eighth([7, 6, 5, 4, 3, 2, 1]),
            day_choghadiya: choghadiyas(0, 1, sunrise, light),
            night_choghadiya: choghadiyas(5, 5, sunset, night),
        })
    }

    /// The panchang of a Nepali date
    pub fn of_nepali_date(date: &crate::NepaliDate) -> Result<Self> {
        let (year, month, day) = date.to_gregorian()?;
        Self::of_day(year, month, day)
    }

    /// Every value with its name, as the bindings give it
    pub fn fields(&self) -> Fields {
        let moment = |jd: Option<JulianDay>| jd.map_or(Value::None, Value::Time);
        let named = |x: Name| {
            Value::Map(vec![
                ("name", Value::Text(x.en)),
                ("name_np", Value::Text(x.np)),
            ])
        };
        let list = |parts: &[Part]| {
            let map = |part: &Part| {
                Value::Map(vec![
                    ("index", Value::Number(part.index.into())),
                    ("name", Value::Text(part.name.en)),
                    ("name_np", Value::Text(part.name.np)),
                    ("start", Value::Time(part.start)),
                    ("end", Value::Time(part.end)),
                ])
            };
            Value::List(parts.iter().map(map).collect())
        };
        let period = |(start, end): Period| {
            Value::Map(vec![
                ("start", Value::Time(start)),
                ("end", Value::Time(end)),
            ])
        };
        let choghadiyas = |eight: &[Choghadiya; 8]| {
            let map = |x: &Choghadiya| {
                Value::Map(vec![
                    ("name", Value::Text(x.name.en)),
                    ("name_np", Value::Text(x.name.np)),
                    ("good", Value::Flag(x.good)),
                    ("start", Value::Time(x.start)),
                    ("end", Value::Time(x.end)),
                ])
            };
            Value::List(eight.iter().map(map).collect())
        };
        let (year, month, day) = days_to_gregorian(self.day());
        vec![
            ("ad", Value::Date(year, month, day)),
            (
                "astronomical_bs",
                Value::Date(self.bs.year, self.bs.month, self.bs.day),
            ),
            ("tithi", list(&self.tithi)),
            ("nakshatra", list(&self.nakshatra)),
            (
                "nakshatra_quarter",
                Value::Number(self.nakshatra_quarter.into()),
            ),
            ("yoga", list(&self.yoga)),
            ("karana", list(&self.karana)),
            ("sunrise", Value::Time(self.sunrise)),
            ("sunset", Value::Time(self.sunset)),
            ("moonrise", moment(self.moonrise)),
            ("moonset", moment(self.moonset)),
            ("moon_lit", Value::Number(self.moon_lit.into())),
            ("moon_phase", named(self.moon_phase)),
            ("elongation", Value::Number(self.elongation.round() as i64)),
            ("sun_rashi", named(self.sun_rashi)),
            ("moon_rashi", list(&self.moon_rashi)),
            ("lunar_month", named(self.lunar_month)),
            ("leap_month", Value::Flag(self.leap_month)),
            ("paksha", named(self.paksha)),
            (
                "sankranti",
                self.sankranti.map_or(Value::None, |(rashi, at)| {
                    Value::Map(vec![
                        ("name", Value::Text(rashi.en)),
                        ("name_np", Value::Text(rashi.np)),
                        ("at", Value::Time(at)),
                    ])
                }),
            ),
            ("ritu", named(self.ritu)),
            ("ayana", named(self.ayana)),
            ("nepal_sambat", Value::Number(self.nepal_sambat.into())),
            ("shaka_sambat", Value::Number(self.shaka_sambat.into())),
            ("kali_year", Value::Number(self.kali_year.into())),
            ("brahma_muhurta", period(self.brahma_muhurta)),
            ("abhijit_muhurta", period(self.abhijit_muhurta)),
            ("rahu_kaal", period(self.rahu_kaal)),
            ("yamaganda", period(self.yamaganda)),
            ("gulika_kaal", period(self.gulika_kaal)),
            ("day_choghadiya", choghadiyas(&self.day_choghadiya)),
            ("night_choghadiya", choghadiyas(&self.night_choghadiya)),
        ]
    }

    /// The sun rises around 6 in the morning in Nepal and a little after midnight in UTC
    fn day(&self) -> i64 {
        self.sunrise.add_days(NEPAL_TZ_OFFSET / 24.0).day()
    }
}

/// Half tithis. The first of a lunar month and its last three come once.
fn karana(index: u8) -> Name {
    KARANAS[match index {
        0 => 10,
        57.. => index - 50,
        _ => (index - 1) % 7,
    } as usize]
}

/// Height of the moon's upper edge over the horizon of Kathmandu, in degrees
fn moon_height(jd: JulianDay) -> f64 {
    let even = utc_to_dynamical(jd);
    let longitude = Elp2000Calculator::apparent_longitude(even) * DEG_TO_RAD;
    let latitude = Elp2000Calculator::latitude(even) * DEG_TO_RAD;
    let tilt = obliquity(even) * DEG_TO_RAD;
    let ascension =
        (longitude.sin() * tilt.cos() - latitude.tan() * tilt.sin()).atan2(longitude.cos());
    let declination =
        (latitude.sin() * tilt.cos() + latitude.cos() * tilt.sin() * longitude.sin()).asin();
    // Meeus, formula 12.4, for the turning of the Earth
    let hour = 280.46061837 + 360.98564736629 * (jd.0 - J2000_0) + NEPAL_LONGITUDE;
    let hour_angle = hour.rem_euclid(FULL_CIRCLE) * DEG_TO_RAD - ascension;
    let here = NEPAL_LATITUDE * DEG_TO_RAD;
    let height =
        (here.sin() * declination.sin() + here.cos() * declination.cos() * hour_angle.cos()).asin();
    // At its rise the centre stands at 0.125 degrees: parallax, less refraction and its radius
    height * RAD_TO_DEG - 0.125
}

/// Moonrise and moonset between midnight and midnight in Nepal
fn moon_times(day: i64) -> (Option<JulianDay>, Option<JulianDay>) {
    let midnight = npt_to_utc(JulianDay::from_day(day, 0.0));
    let (mut rise, mut set) = (None, None);
    let mut was_up = moon_height(midnight) > 0.0;
    for i in 1..=48 {
        let mut high = midnight.add_days(f64::from(i) / 48.0);
        let up = moon_height(high) > 0.0;
        if up == was_up {
            continue;
        }
        was_up = up;
        let mut low = high.add_days(-1.0 / 48.0);
        while high.diff_days(&low) > 1e-5 {
            let middle = low.add_days(high.diff_days(&low) / 2.0);
            if (moon_height(middle) > 0.0) == up {
                high = middle;
            } else {
                low = middle;
            }
        }
        *if up { &mut rise } else { &mut set } = Some(high);
    }
    (rise, set)
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::astronomical::core::time::npt_text;

    /// "19:34" in Nepal
    fn clock(jd: JulianDay) -> String {
        npt_text(jd.add_days(30.0 / 86400.0))[11..16].to_string()
    }

    #[test]
    fn test_a_whole_day() {
        let day = Panchang::of_day(2027, 1, 2).unwrap();
        let ends = |parts: &[Part]| -> Vec<(&str, String)> {
            parts.iter().map(|x| (x.name.en, clock(x.end))).collect()
        };
        let end = |name, time: &str| (name, time.to_string());
        assert_eq!(day.bs, BsDate::new(2083, 9, 18).unwrap());
        assert_eq!(
            ends(&day.tithi),
            [
                end("Krishna Dashami", "14:40"),
                end("Krishna Ekadashi", "16:24")
            ]
        );
        assert_eq!(ends(&day.nakshatra)[0], end("Swati", "19:35"));
        assert_eq!(ends(&day.yoga)[0], end("Sukarma", "11:43"));
        assert_eq!(ends(&day.karana)[1], end("Bava", "03:29"));
        assert_eq!(
            (clock(day.sunrise), clock(day.sunset)),
            ("06:55".into(), "17:20".into())
        );
        assert_eq!(clock(day.moonrise.unwrap()), "02:03");
        assert_eq!(clock(day.moonset.unwrap()), "12:59");
        assert_eq!(clock(day.rahu_kaal.0), "09:31");
        assert_eq!((day.lunar_month.en, day.paksha.en), ("Poush", "Krishna"));
        assert_eq!((day.sun_rashi.en, day.ritu.en), ("Dhanu", "Hemanta"));
        assert_eq!((day.nepal_sambat, day.shaka_sambat), (1147, 1948));
        assert_eq!(day.sankranti, None);

        // The sun enters Makar in the evening, so at sunrise it is still in Dhanu
        let first = Panchang::of_day(2027, 1, 14).unwrap();
        let (rashi, at) = first.sankranti.unwrap();
        assert_eq!((rashi.en, &clock(at)[..2]), ("Makar", "21"));
        assert_eq!(first.sun_rashi.en, "Dhanu");
    }

    #[test]
    fn test_choghadiya() {
        let names = |eight: &[Choghadiya; 8]| eight.map(|x| x.name.en).join(" ");
        // As printed for Poush 18, 2083, a Saturday
        let day = Panchang::of_day(2027, 1, 2).unwrap();
        assert_eq!(
            names(&day.day_choghadiya),
            "Kaal Shubh Rog Udveg Char Labh Amrit Kaal"
        );
        assert_eq!(
            names(&day.night_choghadiya),
            "Labh Udveg Shubh Amrit Char Rog Kaal Labh"
        );
        let good = day.day_choghadiya.iter().filter(|x| x.good).count();
        assert_eq!(good, 3);
        assert_eq!(clock(day.day_choghadiya[1].start), "08:13");
        assert_eq!(clock(day.night_choghadiya[4].start), "00:08");
        assert_eq!(day.day_choghadiya[0].start, day.sunrise);
        assert_eq!(day.night_choghadiya[0].start, day.sunset);
        // The first of the day and of the night, from Sunday
        let first: Vec<_> = (3..10)
            .map(|d| Panchang::of_day(2027, 1, d).unwrap())
            .map(|x| (x.day_choghadiya[0].name.en, x.night_choghadiya[0].name.en))
            .collect();
        assert_eq!(
            first,
            [
                ("Udveg", "Shubh"),
                ("Amrit", "Char"),
                ("Rog", "Kaal"),
                ("Labh", "Udveg"),
                ("Shubh", "Amrit"),
                ("Char", "Rog"),
                ("Kaal", "Labh")
            ]
        );
    }

    #[test]
    fn test_moon_phases() {
        // New moon on January 7, 2027 at 20:24 UTC, half on the 15th at 20:34, full on the 22nd at 12:17,
        // half on the 29th at 10:55. In Nepal it is 5:45 later, and a day begins at sunrise.
        let days = |phase| -> Vec<u8> {
            (1..=31)
                .filter(|d| Panchang::of_day(2027, 1, *d).unwrap().moon_phase.en == phase)
                .collect()
        };
        assert_eq!(days("New moon"), [7]);
        assert_eq!(days("Waxing crescent"), (8..15).collect::<Vec<_>>());
        assert_eq!(days("First quarter"), [15]);
        assert_eq!(days("Full moon"), [22]);
        assert_eq!(days("Last quarter"), [29]);
        let day = Panchang::of_day(2027, 1, 2).unwrap();
        assert_eq!(day.moon_phase.np, "घट्दो अर्धचन्द्र");
    }

    #[test]
    fn test_parts_join_up_and_cover_every_day() {
        let recent = gregorian_to_days(2024, 1, 1)..gregorian_to_days(2027, 1, 1);
        let remote = [1, 500, 1500, 3000, 9000]
            .into_iter()
            .flat_map(|year| (0..60).map(move |i| gregorian_to_days(year, 3, 1) + i));
        let (mut no_rise, mut leap) = (0, 0);
        for day in recent.chain(remote) {
            let (y, m, d) = days_to_gregorian(day);
            let panchang = Panchang::of_day(y, m, d).unwrap();
            assert_eq!(panchang.day(), day);
            no_rise += u32::from(panchang.moonrise.is_none());
            leap += u32::from(panchang.leap_month && y == 2026);
            let (next_sunrise, _) = sun_times(day + 1);
            for (parts, size) in [
                (&panchang.tithi, 0.95),
                (&panchang.nakshatra, 1.01),
                (&panchang.yoga, 0.94),
                (&panchang.karana, 0.475),
                (&panchang.moon_rashi, 2.28),
            ] {
                // within a second, when one ends right at sunrise
                assert!(parts[0].start.0 <= panchang.sunrise.0 + 1e-5);
                assert!(parts[parts.len() - 1].end >= next_sunrise);
                assert!(parts.windows(2).all(|x| x[0].end == x[1].start));
                for part in parts {
                    let length = part.end.diff_days(&part.start);
                    assert!((length / size - 1.0).abs() < 0.25, "{y}-{m}-{d} {part:?}");
                }
            }
        }
        assert!((45..55).contains(&no_rise), "{no_rise}");
        // The leap month of Jestha 2083
        assert!((29..=30).contains(&leap), "{leap}");
    }

    #[test]
    fn test_a_tithi_that_ends_at_sunrise() {
        // The next end was once looked for a month later
        for (y, m, d) in [(1997, 10, 6), (2013, 2, 4), (2014, 3, 8), (2017, 3, 19)] {
            let day = Panchang::of_day(y, m, d).unwrap();
            assert!(day.tithi.iter().all(|x| x.end.diff_days(&x.start) < 1.2));
        }
    }

    #[test]
    fn test_what_is_not_a_date() {
        assert!(Panchang::of_day(2026, 2, 29).is_err());
        assert!(Panchang::of_day(2026, 13, 1).is_err());
        assert!(Panchang::of_day(12000, 1, 1).is_err());
    }
}
