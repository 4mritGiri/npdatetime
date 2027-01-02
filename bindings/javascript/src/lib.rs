// npdatetime bindings for JavaScript
//
//  This file is part of npdatetime(Rust).
//
//  npdatetime(Rust) is free software: you can redistribute it and/or modify
//  it under the terms of the MIT License.
//
//  npdatetime(Rust) is distributed in the hope that it will be useful,
//  but WITHOUT ANY WARRANTY; without even the implied warranty of
//  MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
//  MIT License for more details.
//
//  You should have received a copy of the MIT License
//  along with npdatetime(Rust).  If not, see <https://opensource.org/licenses/MIT>.
//
use npdatetime::astronomical::fields::{Fields, Value};
use npdatetime::core::date::gregorian_to_days;
use serde::{Deserialize, Serialize};
use wasm_bindgen::prelude::*;

#[wasm_bindgen]
extern "C" {
    #[wasm_bindgen(js_namespace = console)]
    fn log(s: &str);
}

/// Nepali (Bikram Sambat) date for JavaScript
#[wasm_bindgen]
#[derive(Clone, Serialize, Deserialize)]
pub struct NepaliDate {
    #[wasm_bindgen(skip)]
    pub inner: npdatetime::NepaliDate,
}

#[wasm_bindgen]
impl NepaliDate {
    /// Create a new Nepali date
    ///
    /// @param {number} year - Bikram Sambat year
    /// @param {number} month - Month (1-12)
    /// @param {number} day - Day of month
    /// @returns {NepaliDate} New NepaliDate instance
    ///
    /// @example
    /// const date = new NepaliDate(2077, 5, 19);
    /// console.log(date.toString()); // "2077-05-19"
    #[wasm_bindgen(constructor)]
    pub fn new(year: i32, month: u8, day: u8) -> Result<NepaliDate, JsValue> {
        npdatetime::NepaliDate::new(year, month, day)
            .map(|inner| NepaliDate { inner })
            .map_err(|e| JsValue::from_str(&e.to_string()))
    }

    /// Convert to Gregorian (AD) date
    ///
    /// @returns {Array<number>} [year, month, day]
    ///
    /// @example
    /// const date = new NepaliDate(2077, 5, 19);
    /// const [year, month, day] = date.toGregorian();
    /// console.log(`${year}-${month}-${day}`); // "2020-9-4"
    #[wasm_bindgen(js_name = toGregorian)]
    pub fn to_gregorian(&self) -> Result<Vec<i32>, JsValue> {
        self.inner
            .to_gregorian()
            .map(|(y, m, d)| vec![y, m as i32, d as i32])
            .map_err(|e| JsValue::from_str(&e.to_string()))
    }

    /// Create NepaliDate from Gregorian (AD) date
    ///
    /// @param {number} year - Gregorian year
    /// @param {number} month - Month (1-12)
    /// @param {number} day - Day of month
    /// @returns {NepaliDate} Converted Nepali date
    ///
    /// @example
    /// const date = NepaliDate.fromGregorian(2020, 9, 4);
    /// console.log(date.toString()); // "2077-05-19"
    #[wasm_bindgen(js_name = fromGregorian)]
    pub fn from_gregorian(year: i32, month: u8, day: u8) -> Result<NepaliDate, JsValue> {
        npdatetime::NepaliDate::from_gregorian(year, month, day)
            .map(|inner| NepaliDate { inner })
            .map_err(|e| JsValue::from_str(&e.to_string()))
    }

    /// Get today's Nepali date
    ///
    /// @returns {NepaliDate} Today's date in BS
    #[wasm_bindgen(js_name = today)]
    pub fn today() -> Result<NepaliDate, JsValue> {
        let now = js_sys::Date::new_0();
        let year = now.get_full_year() as i32;
        let month = (now.get_month() + 1) as u8;
        let day = now.get_date() as u8;

        npdatetime::NepaliDate::from_gregorian(year, month, day)
            .map(|inner| NepaliDate { inner })
            .map_err(|e| JsValue::from_str(&e.to_string()))
    }

    /// Format the date as a string
    ///
    /// @param {string} format - Format string (strftime-style)
    /// @returns {string} Formatted date string
    ///
    /// @example
    /// const date = new NepaliDate(2077, 5, 19);
    /// console.log(date.format("%d %B %Y")); // "19 Bhadra 2077"
    pub fn format(&self, format_str: &str) -> String {
        self.inner.format(format_str)
    }

    /// Add days to the date
    ///
    /// @param {number} days - Number of days to add (can be negative)
    /// @returns {NepaliDate} New date after adding days
    #[wasm_bindgen(js_name = addDays)]
    pub fn add_days(&self, days: i32) -> Result<NepaliDate, JsValue> {
        self.inner
            .add_days(days)
            .map(|inner| NepaliDate { inner })
            .map_err(|e| JsValue::from_str(&e.to_string()))
    }

    /// Get the ordinal representation of the date (days since 1975-01-01 BS)
    #[wasm_bindgen(js_name = toOrdinal)]
    pub fn to_ordinal(&self) -> i32 {
        self.inner.to_ordinal()
    }

    /// Create NepaliDate from an ordinal
    #[wasm_bindgen(js_name = fromOrdinal)]
    pub fn from_ordinal(ordinal: i32) -> Result<NepaliDate, JsValue> {
        npdatetime::NepaliDate::from_ordinal(ordinal)
            .map(|inner| NepaliDate { inner })
            .map_err(|e| JsValue::from_str(&e.to_string()))
    }

    /// Get the Nepali Fiscal Year (e.g., "2080/81")
    #[wasm_bindgen(getter, js_name = fiscalYear)]
    pub fn fiscal_year(&self) -> String {
        self.inner.fiscal_year()
    }

    /// Get the fiscal quarter (1-4)
    #[wasm_bindgen(getter, js_name = fiscalQuarter)]
    pub fn fiscal_quarter(&self) -> u8 {
        self.inner.fiscal_quarter()
    }

    /// Whether the calendar of this year is final. In a later year the date can still move by a day.
    #[wasm_bindgen(getter, js_name = isConfirmed)]
    pub fn is_confirmed(&self) -> bool {
        self.inner.is_confirmed()
    }

    /// Format the date in Unicode Devanagari script
    #[wasm_bindgen(js_name = formatUnicode)]
    pub fn format_unicode(&self) -> String {
        self.inner.format_unicode()
    }

    /// Generate a visual month calendar
    #[wasm_bindgen(js_name = monthCalendar)]
    pub fn month_calendar(&self) -> String {
        self.inner.month_calendar()
    }

    /// Get the year
    #[wasm_bindgen(getter)]
    pub fn year(&self) -> i32 {
        self.inner.year
    }

    /// Get the month (1-12)
    #[wasm_bindgen(getter)]
    pub fn month(&self) -> u8 {
        self.inner.month
    }

    /// Get the day
    #[wasm_bindgen(getter)]
    pub fn day(&self) -> u8 {
        self.inner.day
    }

    /// String representation
    #[wasm_bindgen(js_name = toString)]
    pub fn to_string(&self) -> String {
        format!("{}", self.inner)
    }

    /// Get the tithi of the day: the one at sunrise in Kathmandu, as in a printed calendar
    ///
    /// @returns {string} Tithi name (e.g., "Shukla Pratipada")
    #[wasm_bindgen]
    pub fn tithi(&self) -> Result<String, JsValue> {
        let (y, m, d) = self
            .inner
            .to_gregorian()
            .map_err(|e| JsValue::from_str(&e.to_string()))?;

        use npdatetime::astronomical::TithiCalculator;

        let tithi = TithiCalculator::of_day(y, m, d);

        Ok(format!("{} {}", tithi.paksha, tithi.name()))
    }

    /// Get the tithi at sunrise in Kathmandu with its paksha and index, start and end times in NPT
    #[wasm_bindgen(js_name = tithiDetails)]
    pub fn tithi_details(&self) -> Result<JsValue, JsValue> {
        let (y, m, d) = self
            .inner
            .to_gregorian()
            .map_err(|e| JsValue::from_str(&e.to_string()))?;

        use npdatetime::astronomical::core::time::npt_text;
        use npdatetime::astronomical::solar::sunrise::kathmandu_sunrise;
        use npdatetime::astronomical::TithiCalculator;

        let sunrise = kathmandu_sunrise(y, m, d);
        let tithi = TithiCalculator::get_tithi(sunrise);

        let start_jd = TithiCalculator::find_tithi_end(tithi.index - 1, sunrise).unwrap_or(sunrise);
        let end_jd = TithiCalculator::find_tithi_end(tithi.index, sunrise).unwrap_or(sunrise);

        #[derive(Serialize)]
        struct TithiInfo {
            name: String,
            paksha: String,
            index: u8,
            start_time: String,
            end_time: String,
        }

        let info = TithiInfo {
            name: format!("{} {}", tithi.paksha, tithi.name()),
            paksha: format!("{}", tithi.paksha),
            index: tithi.index,
            start_time: npt_text(start_jd),
            end_time: npt_text(end_jd),
        };

        serde_wasm_bindgen::to_value(&info).map_err(|e| JsValue::from_str(&e.to_string()))
    }

    /// The panchang of the day in Kathmandu, from sunrise to the next sunrise
    ///
    /// @returns {object} tithi, nakshatra, yoga, karana and moonRashi are lists of
    ///   {index, name, nameNp, start, end}; the first one is there at sunrise. All moments are
    ///   milliseconds for `new Date()`. moonrise and moonset can be null.
    ///
    /// @example
    /// const day = new NepaliDate(2083, 9, 18).panchang();
    /// day.tithi[0].name;              // "Krishna Dashami"
    /// new Date(day.sunrise);
    #[wasm_bindgen]
    pub fn panchang(&self) -> Result<JsValue, JsValue> {
        let (y, m, d) = self
            .inner
            .to_gregorian()
            .map_err(|e| JsValue::from_str(&e.to_string()))?;
        panchang(y, m, d)
    }
}

/// Astronomical Bikram Sambat date for JavaScript
#[wasm_bindgen]
#[derive(Clone, Serialize, Deserialize)]
pub struct BsDate {
    #[wasm_bindgen(skip)]
    pub inner: npdatetime::astronomical::BsDate,
}

#[wasm_bindgen]
impl BsDate {
    /// Create a new astronomical BS date
    #[wasm_bindgen(constructor)]
    pub fn new(year: i32, month: u8, day: u8) -> Result<BsDate, JsValue> {
        npdatetime::astronomical::BsDate::new(year, month, day)
            .map(|inner| BsDate { inner })
            .map_err(|e| JsValue::from_str(&e.to_string()))
    }

    #[wasm_bindgen(js_name = toGregorian)]
    pub fn to_gregorian(&self) -> Result<Vec<i32>, JsValue> {
        self.inner
            .to_gregorian()
            .map(|(y, m, d)| vec![y, m as i32, d as i32])
            .map_err(|e| JsValue::from_str(&e.to_string()))
    }

    #[wasm_bindgen(js_name = fromGregorian)]
    pub fn from_gregorian(year: i32, month: u8, day: u8) -> Result<BsDate, JsValue> {
        npdatetime::astronomical::BsDate::from_gregorian(year, month, day)
            .map(|inner| BsDate { inner })
            .map_err(|e| JsValue::from_str(&e.to_string()))
    }

    #[wasm_bindgen(getter)]
    pub fn year(&self) -> i32 {
        self.inner.year
    }
    #[wasm_bindgen(getter)]
    pub fn month(&self) -> u8 {
        self.inner.month
    }
    #[wasm_bindgen(getter)]
    pub fn day(&self) -> u8 {
        self.inner.day
    }

    #[wasm_bindgen(js_name = toString)]
    pub fn to_string(&self) -> String {
        format!("{}", self.inner)
    }

    /// The day on which each month of a year begins, and the next year: 13 numbers, in days from
    /// 1 January 1970. With them any date of the year is found without asking again.
    #[wasm_bindgen(js_name = monthStarts)]
    pub fn month_starts(year: i32) -> Result<Vec<i32>, JsValue> {
        let epoch = gregorian_to_days(1970, 1, 1);
        npdatetime::astronomical::calendar::SolarMonthCalculator::month_starts(year)
            .map(|starts| starts.iter().map(|day| (day - epoch) as i32).collect())
            .map_err(|e| JsValue::from_str(&e))
    }

    /// The panchang of the day in Kathmandu, from sunrise to the next sunrise
    ///
    /// @returns {object} tithi, nakshatra, yoga, karana and moonRashi are lists of
    ///   {index, name, nameNp, start, end}; the first one is there at sunrise. All moments are
    ///   milliseconds for `new Date()`. moonrise and moonset can be null.
    ///
    /// @example
    /// const day = new BsDate(2083, 9, 18).panchang();
    /// day.tithi[0].name;              // "Krishna Dashami"
    /// new Date(day.sunrise);
    #[wasm_bindgen]
    pub fn panchang(&self) -> Result<JsValue, JsValue> {
        let (y, m, d) = self
            .inner
            .to_gregorian()
            .map_err(|e| JsValue::from_str(&e.to_string()))?;
        panchang(y, m, d)
    }

    /// Get the tithi of the day: the one at sunrise in Kathmandu, as in a printed calendar
    #[wasm_bindgen]
    pub fn tithi(&self) -> Result<String, JsValue> {
        let (y, m, d) = self
            .inner
            .to_gregorian()
            .map_err(|e| JsValue::from_str(&e.to_string()))?;

        use npdatetime::astronomical::TithiCalculator;

        let tithi = TithiCalculator::of_day(y, m, d);

        Ok(format!("{} {}", tithi.paksha, tithi.name()))
    }
}

/// The panchang of an AD date. See `NepaliDate.panchang()`.
#[wasm_bindgen]
pub fn panchang(year: i32, month: u8, day: u8) -> Result<JsValue, JsValue> {
    npdatetime::astronomical::Panchang::of_day(year, month, day)
        .map(|day| object(day.fields()))
        .map_err(|e| JsValue::from_str(&e.to_string()))
}

/// The moon as it is seen from Kathmandu at a moment
///
/// @param {number} moment - Milliseconds since 1970, as in Date
/// @returns {Object} Degrees: azimuth (from north by east), altitude, elongation (from the sun), and litEdge and north
///   (from straight up towards the left). distance in km, lit from 0 to 100. Moments: nextNew, nextFull, and rise, highest
///   and set of the way over the sky that it is on, or of the next one when up is false. highestAltitude in degrees.
///
/// @example
/// moon(Date.now()).altitude; // below 0 it is down
#[wasm_bindgen]
pub fn moon(moment: f64) -> Result<JsValue, JsValue> {
    let moon = npdatetime::astronomical::Moon::at(julian_day(moment)?);
    let result = object(vec![
        ("next_new", Value::Time(moon.next_new)),
        ("next_full", Value::Time(moon.next_full)),
        ("up", Value::Flag(moon.up)),
        ("rise", Value::Time(moon.rise)),
        ("highest", Value::Time(moon.highest)),
        ("set", Value::Time(moon.set)),
    ]);
    with_numbers(
        result,
        &[
            ("azimuth", moon.azimuth),
            ("altitude", moon.altitude),
            ("distance", moon.distance),
            ("lit", moon.lit),
            ("elongation", moon.elongation),
            ("litEdge", moon.lit_edge),
            ("north", moon.north),
            ("highestAltitude", moon.highest_altitude),
        ],
    )
}

/// A moment of JavaScript, in the years that the panchang has
fn julian_day(moment: f64) -> Result<npdatetime::astronomical::core::JulianDay, JsValue> {
    if !(-64_000_000_000_000.0..=254_000_000_000_000.0).contains(&moment) {
        return Err(JsValue::from_str("The sky is for the years -56 to 9999 AD"));
    }
    Ok(npdatetime::astronomical::core::JulianDay(
        moment / 86_400_000.0 + 2440587.5,
    ))
}

fn with_numbers(object: JsValue, numbers: &[(&str, f64)]) -> Result<JsValue, JsValue> {
    for (name, value) in numbers {
        js_sys::Reflect::set(&object, &(*name).into(), &(*value).into())?;
    }
    Ok(object)
}

/// The sky over Kathmandu at a moment: the sun, the moon, the planets and how the stars are turned
///
/// @param {number} moment - Milliseconds since 1970, as in Date
/// @returns {Object} sun and moon: {azimuth, altitude, distance}, in degrees and km. planets: the same with name, nameNp and
///   magnitude, from Mercury to Saturn. stars: nine numbers, the rows of a matrix. Multiplied with the direction of a star in
///   the coordinates of 2000 (x to ascension 0, y to 6 hours, z to the pole) they give how far it is to the east, north and up.
///
/// @example
/// sky(Date.now()).sun.altitude; // below 0 it is night
#[wasm_bindgen]
pub fn sky(moment: f64) -> Result<JsValue, JsValue> {
    use npdatetime::astronomical::{moon::moon_place, planets, sky::star_turn, Sun};
    let jd = julian_day(moment)?;
    let place = |object, azimuth, altitude, distance| {
        with_numbers(
            object,
            &[
                ("azimuth", azimuth),
                ("altitude", altitude),
                ("distance", distance),
            ],
        )
    };
    let sun = Sun::at(jd);
    let (azimuth, altitude, distance) = moon_place(jd);
    let result = js_sys::Object::new();
    let set = |name: &str, value: &JsValue| js_sys::Reflect::set(&result, &name.into(), value);
    set(
        "sun",
        &place(object(vec![]), sun.azimuth, sun.altitude, sun.distance)?,
    )?;
    set("moon", &place(object(vec![]), azimuth, altitude, distance)?)?;
    let list = js_sys::Array::new();
    for x in planets(jd) {
        let names = object(vec![
            ("name", Value::Text(x.name.en)),
            ("name_np", Value::Text(x.name.np)),
        ]);
        list.push(&with_numbers(
            place(names, x.azimuth, x.altitude, x.distance)?,
            &[("magnitude", x.magnitude)],
        )?);
    }
    set("planets", &list)?;
    let stars: js_sys::Array = star_turn(jd)
        .into_iter()
        .flatten()
        .map(JsValue::from)
        .collect();
    set("stars", &stars)?;
    Ok(result.into())
}

/// The light of an AD date in Kathmandu
///
/// @returns {Object} Moments: astronomicalDawn, nauticalDawn and civilDawn (the sun is 18, 12 and 6 degrees below the
///   horizon), sunrise, noon (the sun is highest), sunset, civilDusk, nauticalDusk and astronomicalDusk
#[wasm_bindgen(js_name = sunDay)]
pub fn sun_day(year: i32, month: u8, day: u8) -> Result<JsValue, JsValue> {
    let day = npdatetime::astronomical::SunDay::of_day(year, month, day)
        .map_err(|e| JsValue::from_str(&e.to_string()))?;
    Ok(object(vec![
        ("astronomical_dawn", Value::Time(day.astronomical_dawn)),
        ("nautical_dawn", Value::Time(day.nautical_dawn)),
        ("civil_dawn", Value::Time(day.civil_dawn)),
        ("sunrise", Value::Time(day.sunrise)),
        ("noon", Value::Time(day.noon)),
        ("sunset", Value::Time(day.sunset)),
        ("civil_dusk", Value::Time(day.civil_dusk)),
        ("nautical_dusk", Value::Time(day.nautical_dusk)),
        ("astronomical_dusk", Value::Time(day.astronomical_dusk)),
    ]))
}

/// The equinoxes and solstices of an AD year
///
/// @returns {Array} Four of {name, nameNp, at}, from March to December. `at` is a moment in milliseconds.
#[wasm_bindgen]
pub fn seasons(year: i32) -> Result<js_sys::Array, JsValue> {
    if !(-55..=9998).contains(&year) {
        return Err(JsValue::from_str(
            "The seasons are for the years -55 to 9998 AD",
        ));
    }
    Ok(npdatetime::astronomical::seasons(year)
        .iter()
        .map(|x| {
            object(vec![
                ("name", Value::Text(x.name.en)),
                ("name_np", Value::Text(x.name.np)),
                ("at", Value::Time(x.at)),
            ])
        })
        .collect())
}

/// The names of a phase
///
/// @param {number} elongation - From the sun to the moon, in degrees: 0 at new moon, 180 at full moon
/// @returns {Object} {name, nameNp, tithi, tithiNp}
#[wasm_bindgen(js_name = moonPhase)]
pub fn moon_phase(elongation: f64) -> JsValue {
    use npdatetime::astronomical::panchang::{phase_name, tithi_name};
    let (phase, tithi) = (phase_name(elongation), tithi_name(elongation));
    object(vec![
        ("name", Value::Text(phase.en)),
        ("name_np", Value::Text(phase.np)),
        ("tithi", Value::Text(tithi.en)),
        ("tithi_np", Value::Text(tithi.np)),
    ])
}

/// The holidays and festivals of a BS year, in the order of their days
///
/// @param {number} bsYear - 1 to 9999
/// @param {boolean} [astronomical] - Take the year of the astronomical calendar. Years outside 1975-2100 always are.
/// @returns {Array} [{name, nameNp, holiday, bs: [year, month, day], ad: [year, month, day]}]
///
/// @example
/// festivals(2083).find((x) => x.name === "Tihar (Bhai Tika)").ad; // [2026, 11, 11]
#[wasm_bindgen]
pub fn festivals(bs_year: i32, astronomical: Option<bool>) -> Result<js_sys::Array, JsValue> {
    use npdatetime::astronomical::BsYear;
    let calendar = if astronomical.unwrap_or(false) {
        BsYear::Astronomical
    } else {
        BsYear::Official
    };
    npdatetime::astronomical::festivals(bs_year, calendar)
        .map(|all| all.iter().map(|x| object(x.fields())).collect())
        .map_err(|e| JsValue::from_str(&e.to_string()))
}

/// Names are camelCase, moments are milliseconds since 1970
fn object(fields: Fields) -> JsValue {
    let object = js_sys::Object::new();
    for (name, value) in fields {
        let mut words = name.split('_');
        let mut key = words.next().unwrap_or_default().to_string();
        for word in words {
            key.push_str(&word[..1].to_uppercase());
            key.push_str(&word[1..]);
        }
        let _ = js_sys::Reflect::set(&object, &JsValue::from_str(&key), &js_value(value));
    }
    object.into()
}

fn js_value(value: Value) -> JsValue {
    match value {
        Value::None => JsValue::NULL,
        Value::Flag(x) => x.into(),
        Value::Number(x) => (x as f64).into(),
        Value::Text(x) => x.into(),
        Value::Time(x) => ((x.0 - 2440587.5) * 86_400_000.0).round().into(),
        Value::Date(y, m, d) => [y, m.into(), d.into()]
            .into_iter()
            .map(JsValue::from)
            .collect::<js_sys::Array>()
            .into(),
        Value::Map(x) => object(x),
        Value::List(x) => x
            .into_iter()
            .map(js_value)
            .collect::<js_sys::Array>()
            .into(),
    }
}

/// Use corrected BS years for every conversion.
///
/// @param {string} json - Month lengths: {"2083": [31, 31, ...]},
///   [{"year": 2083, "months": [31, 31, ...]}], or either of them under the key "years".
///   "confirmed": 2084 in an object is the last year that is final
/// @returns {string} JSON of the years that now differ from the built-in calendar
/// @throws {string} when the data cannot be right; the calendar stays as it was
#[wasm_bindgen(js_name = setCalendar)]
pub fn set_calendar(json: &str) -> Result<String, JsValue> {
    let calendar =
        npdatetime::Calendar::from_json(json).map_err(|e| JsValue::from_str(&e.to_string()))?;
    let years: Vec<String> = calendar
        .changes()
        .iter()
        .map(|(year, months)| format!("\"{year}\":{months:?}"))
        .collect();
    npdatetime::set_calendar(calendar);
    Ok(format!("{{{}}}", years.join(",")))
}

/// Go back to the built-in calendar.
#[wasm_bindgen(js_name = resetCalendar)]
pub fn reset_calendar() {
    npdatetime::reset_calendar();
}

/// The last BS year whose calendar is final.
#[wasm_bindgen(js_name = confirmedYear)]
pub fn confirmed_year() -> i32 {
    npdatetime::calendar().confirmed()
}

/// Initialize WASM module
#[wasm_bindgen(start)]
pub fn init() {
    #[cfg(feature = "console_error_panic_hook")]
    console_error_panic_hook::set_once();
}
