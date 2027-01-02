use crate::core::error::{NpdatetimeError, Result};
use std::fmt;

// Reference point: Start of BS 1975
pub const BS_EPOCH_YEAR: i32 = 1975;
pub const BS_EPOCH_AD: (i32, u8, u8) = (1918, 4, 13);

/// Month names in Nepali
pub const NEPALI_MONTHS: [&str; 12] = [
    "Baisakh", "Jestha", "Ashadh", "Shrawan", "Bhadra", "Ashwin", "Kartik", "Mangsir", "Poush",
    "Magh", "Falgun", "Chaitra",
];

/// Month names in Nepali (Devanagari)
pub const NEPALI_MONTHS_UNICODE: [&str; 12] = [
    "बैशाख",
    "जेष्ठ",
    "आषाढ",
    "श्रावण",
    "भाद्र",
    "आश्विन",
    "कार्तिक",
    "मंसिर",
    "पौष",
    "माघ",
    "फाल्गुन",
    "चैत्र",
];

/// Weekday names in Nepali
pub const NEPALI_WEEKDAYS: [&str; 7] = [
    "Aaitabaar",
    "Sombaar",
    "Mangalbaar",
    "Budhabaar",
    "Bihibaar",
    "Shukrabaar",
    "Shanibaar",
];

#[cfg(feature = "serde")]
use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Copy, PartialEq, Eq, PartialOrd, Ord)]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
pub struct NepaliDate {
    pub year: i32,
    pub month: u8,
    pub day: u8,
}

impl NepaliDate {
    /// Creates a new Nepali date
    pub fn new(year: i32, month: u8, day: u8) -> Result<Self> {
        if !(1..=12).contains(&month) {
            return Err(NpdatetimeError::InvalidDate(format!(
                "Month must be between 1 and 12, got {}",
                month
            )));
        }

        if year < BS_EPOCH_YEAR {
            return Err(Self::before_epoch());
        }

        let max_day = Self::days_in_month(year, month)?;
        if day < 1 || day > max_day {
            return Err(NpdatetimeError::InvalidDate(format!(
                "Day must be between 1 and {}, got {}",
                max_day, day
            )));
        }

        Ok(NepaliDate { year, month, day })
    }

    /// Returns the number of days in a given month
    pub fn days_in_month(year: i32, month: u8) -> Result<u8> {
        if !(1..=12).contains(&month) {
            return Err(NpdatetimeError::InvalidDate(format!(
                "Invalid month: {}",
                month
            )));
        }

        #[cfg(feature = "lookup-tables")]
        if (1975..=2100).contains(&year) {
            return crate::lookup::get_days_in_month(year, month);
        }

        #[cfg(feature = "astronomical")]
        {
            let cal = crate::astronomical::calendar::BsCalendar::new();
            return Ok(cal.calculate_month_days(year, month));
        }

        #[allow(unreachable_code)]
        Err(NpdatetimeError::OutOfRange(format!(
            "Year {} is out of supported range (or no calendar provider feature enabled)",
            year
        )))
    }

    fn before_epoch() -> NpdatetimeError {
        NpdatetimeError::OutOfRange("Date is before the BS epoch".to_string())
    }

    /// Days from 1975-01-01 BS to the first day of a `year` that is not in the table
    fn year_start(year: i32) -> Result<i64> {
        if year < BS_EPOCH_YEAR {
            return Err(Self::before_epoch());
        }
        let (mut from, mut days) = Self::table_end();
        while from < year {
            days += Self::year_days(from)?;
            from += 1;
        }
        Ok(days)
    }

    /// The first year that is not in the table, and its start
    fn table_end() -> (i32, i64) {
        #[cfg(feature = "lookup-tables")]
        {
            let calendar = crate::lookup::calendar();
            let year = calendar.years().1 + 1;
            if let Some(start) = calendar.year_start(year) {
                return (year, start);
            }
        }
        (BS_EPOCH_YEAR, 0)
    }

    fn year_days(year: i32) -> Result<i64> {
        (1..=12)
            .map(|month| Self::days_in_month(year, month).map(i64::from))
            .sum()
    }

    /// Days from 1975-01-01 BS to this date
    fn days_since_epoch(&self) -> Result<i64> {
        #[cfg(feature = "lookup-tables")]
        if let Some(start) = crate::lookup::calendar().month_start(self.year, self.month) {
            return Ok(start + i64::from(self.day) - 1);
        }

        let mut days = Self::year_start(self.year)?;
        for month in 1..self.month {
            days += i64::from(Self::days_in_month(self.year, month)?);
        }
        Ok(days + i64::from(self.day) - 1)
    }

    fn from_days_since_epoch(days: i64) -> Result<Self> {
        #[cfg(feature = "lookup-tables")]
        if let Some((year, month, day)) = crate::lookup::calendar().date_of(days) {
            return Ok(NepaliDate { year, month, day });
        }

        let (mut year, start) = Self::table_end();
        let mut left = days - start;
        loop {
            let year_days = Self::year_days(year)?;
            if left < year_days {
                break;
            }
            left -= year_days;
            year += 1;
        }
        let mut month = 1u8;
        loop {
            let month_days = i64::from(Self::days_in_month(year, month)?);
            if left < month_days {
                break;
            }
            left -= month_days;
            month += 1;
        }
        Self::new(year, month, (left + 1) as u8)
    }

    /// Converts Nepali date to Gregorian date (year, month, day)
    pub fn to_gregorian(&self) -> Result<(i32, u8, u8)> {
        Ok(days_to_gregorian(epoch_day() + self.days_since_epoch()?))
    }

    /// Creates a Nepali date from a Gregorian date
    pub fn from_gregorian(year: i32, month: u8, day: u8) -> Result<Self> {
        Self::from_days_since_epoch(gregorian_days_since_epoch(year, month, day, BS_EPOCH_AD)?)
    }

    /// Returns the ordinal representation of the date (days since 1975-01-01 BS)
    /// 1975-01-01 BS is ordinal 1.
    ///
    /// Returns 0 for a date built by hand that is outside the supported years.
    pub fn to_ordinal(&self) -> i32 {
        self.days_since_epoch().map_or(0, |days| days as i32 + 1)
    }

    /// Creates a NepaliDate from an ordinal (days since 1975-01-01 BS)
    pub fn from_ordinal(ordinal: i32) -> Result<Self> {
        if ordinal < 1 {
            return Err(NpdatetimeError::InvalidDate(
                "Ordinal must be at least 1".to_string(),
            ));
        }
        Self::from_days_since_epoch(i64::from(ordinal) - 1)
    }

    /// Returns today's date in Nepal, whatever the time zone of the computer
    pub fn today() -> Result<Self> {
        use std::time::{SystemTime, UNIX_EPOCH};

        let duration = SystemTime::now().duration_since(UNIX_EPOCH).unwrap();

        Self::in_nepal_at(duration.as_secs())
    }

    /// The date in Nepal (UTC+05:45) at a Unix time
    fn in_nepal_at(unix_seconds: u64) -> Result<Self> {
        let days = (unix_seconds + 20_700) / 86400;
        let (year, month, day) = unix_epoch_to_gregorian(days);

        Self::from_gregorian(year, month, day)
    }

    /// Returns the Nepali Fiscal Year for the date.
    /// In Nepal, the fiscal year starts on Shrawan 1.
    /// Returns a string like "2080/81"
    pub fn fiscal_year(&self) -> String {
        if self.month >= 4 {
            // Shrawan (4) or later
            format!("{}/{:02}", self.year, (self.year + 1) % 100)
        } else {
            // Before Shrawan
            format!("{}/{:02}", self.year - 1, self.year % 100)
        }
    }

    /// Returns the fiscal quarter (1-4)
    /// Q1: Shrawan, Bhadra, Ashwin
    /// Q2: Kartik, Mangsir, Poush
    /// Q3: Magh, Falgun, Chaitra
    /// Q4: Baisakh, Jestha, Ashadh
    pub fn fiscal_quarter(&self) -> u8 {
        match self.month {
            4..=6 => 1,
            7..=9 => 2,
            10..=12 => 3,
            1..=3 => 4,
            _ => 1, // Should not happen
        }
    }

    /// Whether the calendar of this year is final. In a later year the date can still move by a day,
    /// because Nepal finalizes each year only shortly before it begins.
    #[cfg(feature = "lookup-tables")]
    pub fn is_confirmed(&self) -> bool {
        self.year <= crate::lookup::calendar().confirmed()
    }

    /// Formats the date as a string
    pub fn format(&self, format_str: &str) -> String {
        format_str
            .replace("%Y", &self.year.to_string())
            .replace("%m", &format!("{:02}", self.month))
            .replace("%d", &format!("{:02}", self.day))
            .replace("%B", NEPALI_MONTHS[(self.month - 1) as usize])
            .replace("%b", &NEPALI_MONTHS[(self.month - 1) as usize][..3])
    }

    /// Adds days to the date
    pub fn add_days(&self, days: i32) -> Result<Self> {
        let total_days = self.days_since_epoch()? + i64::from(days);
        if total_days < 0 {
            return Err(Self::before_epoch());
        }
        Self::from_days_since_epoch(total_days)
    }
}

impl fmt::Display for NepaliDate {
    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
        write!(f, "{}-{:02}-{:02}", self.year, self.month, self.day)
    }
}

// Gregorian helpers (keeping them here for now, could go to utils)

pub fn is_gregorian_leap_year(year: i32) -> bool {
    (year % 4 == 0 && year % 100 != 0) || (year % 400 == 0)
}

pub fn gregorian_days_in_month(year: i32, month: u8) -> u8 {
    match month {
        1 | 3 | 5 | 7 | 8 | 10 | 12 => 31,
        4 | 6 | 9 | 11 => 30,
        2 => {
            if is_gregorian_leap_year(year) {
                29
            } else {
                28
            }
        }
        _ => 0,
    }
}

pub fn gregorian_days_since_epoch(
    year: i32,
    month: u8,
    day: u8,
    epoch: (i32, u8, u8),
) -> Result<i64> {
    let (ey, em, ed) = epoch;

    if year < ey || (year == ey && month < em) || (year == ey && month == em && day < ed) {
        return Err(NpdatetimeError::OutOfRange(
            "Date is before the BS epoch".to_string(),
        ));
    }

    Ok(gregorian_to_days(year, month, day) - gregorian_to_days(ey, em, ed))
}

/// Number of the first day of the BS calendar table, counted as in `gregorian_to_days`
pub(crate) fn epoch_day() -> i64 {
    gregorian_to_days(BS_EPOCH_AD.0, BS_EPOCH_AD.1, BS_EPOCH_AD.2)
}

/// Number of a Gregorian day; 0001-01-01 is day 1
pub fn gregorian_to_days(year: i32, month: u8, day: u8) -> i64 {
    let years = i64::from(year) - 1;
    let mut days =
        years * 365 + years.div_euclid(4) - years.div_euclid(100) + years.div_euclid(400);
    for m in 1..month {
        days += i64::from(gregorian_days_in_month(year, m));
    }
    days + i64::from(day)
}

/// The Gregorian day with a number from `gregorian_to_days`
pub fn days_to_gregorian(days: i64) -> (i32, u8, u8) {
    // 400 years have 146097 days. The guess is never too late and at most a year early.
    let mut year = ((days - 1) * 400).div_euclid(146_097) as i32;
    while gregorian_to_days(year + 1, 1, 1) <= days {
        year += 1;
    }
    let mut left = days - gregorian_to_days(year, 1, 1) + 1;
    let mut month = 1u8;
    loop {
        let month_days = i64::from(gregorian_days_in_month(year, month));
        if left <= month_days {
            return (year, month, left as u8);
        }
        left -= month_days;
        month += 1;
    }
}

pub fn unix_epoch_to_gregorian(days_since_epoch: u64) -> (i32, u8, u8) {
    let base_days = gregorian_to_days(1970, 1, 1);
    let total_days = base_days + days_since_epoch as i64;
    days_to_gregorian(total_days)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn a_year_before_the_first_one_is_refused() {
        assert!(NepaliDate::new(1974, 1, 1).is_err());
        let by_hand = NepaliDate {
            year: 1974,
            month: 1,
            day: 1,
        };
        assert!(by_hand.to_gregorian().is_err());
    }

    #[cfg(any(feature = "lookup-tables", feature = "astronomical"))]
    #[test]
    fn today_is_the_day_in_nepal() {
        // 2026-12-31 18:14:59 and 18:15:00 UTC, the last second and midnight in Nepal
        let midnight = 1_798_740_900;
        let at = |seconds| NepaliDate::in_nepal_at(seconds).unwrap().to_string();
        assert_eq!(at(midnight - 1), "2083-09-16");
        assert_eq!(at(midnight), "2083-09-17");
    }

    #[cfg(any(feature = "lookup-tables", feature = "astronomical"))]
    #[test]
    fn test_create_valid_date() {
        let date = NepaliDate::new(2077, 5, 19).unwrap();
        assert_eq!(date.year, 2077);
        assert_eq!(date.month, 5);
        assert_eq!(date.day, 19);
    }

    #[test]
    fn test_invalid_month() {
        assert!(NepaliDate::new(2077, 13, 1).is_err());
        assert!(NepaliDate::new(2077, 0, 1).is_err());
    }

    #[cfg(any(feature = "lookup-tables", feature = "astronomical"))]
    #[test]
    fn test_conversion_to_gregorian() {
        let bs_date = NepaliDate::new(2000, 1, 1).unwrap();
        let ad_date = bs_date.to_gregorian().unwrap();
        assert_eq!(ad_date, (1943, 4, 14));
    }

    #[cfg(any(feature = "lookup-tables", feature = "astronomical"))]
    #[test]
    fn test_conversion_from_gregorian() {
        let bs_date = NepaliDate::from_gregorian(1943, 4, 14).unwrap();
        assert_eq!(bs_date.year, 2000);
        assert_eq!(bs_date.month, 1);
        assert_eq!(bs_date.day, 1);
    }

    #[test]
    fn test_gregorian_day_numbers() {
        assert_eq!(gregorian_to_days(1, 1, 1), 1);
        assert_eq!(gregorian_to_days(1970, 1, 1), 719_163);
        let mut date = (1, 1, 1);
        for days in 1..=900_000 {
            assert_eq!(days_to_gregorian(days), date);
            assert_eq!(gregorian_to_days(date.0, date.1, date.2), days);
            date.2 += 1;
            if date.2 > gregorian_days_in_month(date.0, date.1) {
                date = if date.1 == 12 {
                    (date.0 + 1, 1, 1)
                } else {
                    (date.0, date.1 + 1, 1)
                };
            }
        }
    }

    #[cfg(feature = "lookup-tables")]
    #[test]
    fn test_every_day_converts_there_and_back() {
        let mut date = NepaliDate::new(1975, 1, 1).unwrap();
        for days in 0..45_000 {
            let (y, m, d) = date.to_gregorian().unwrap();
            assert_eq!(gregorian_to_days(y, m, d), epoch_day() + days);
            assert_eq!(NepaliDate::from_gregorian(y, m, d).unwrap(), date);
            assert_eq!(NepaliDate::from_ordinal(date.to_ordinal()).unwrap(), date);
            date = date.add_days(1).unwrap();
        }
    }

    #[cfg(any(feature = "lookup-tables", feature = "astronomical"))]
    #[test]
    fn test_format() {
        let date = NepaliDate::new(2077, 5, 19).unwrap();
        assert_eq!(date.format("%Y-%m-%d"), "2077-05-19");
        assert_eq!(date.format("%d %B %Y"), "19 Bhadra 2077");
    }

    #[cfg(any(feature = "lookup-tables", feature = "astronomical"))]
    #[test]
    fn test_display() {
        let date = NepaliDate::new(2077, 5, 19).unwrap();
        assert_eq!(format!("{}", date), "2077-05-19");
    }

    #[cfg(any(feature = "lookup-tables", feature = "astronomical"))]
    #[test]
    fn test_add_days_within_month() {
        let date = NepaliDate::new(2077, 5, 10).unwrap();
        let new_date = date.add_days(5).unwrap();
        assert_eq!(new_date.year, 2077);
        assert_eq!(new_date.month, 5);
        assert_eq!(new_date.day, 15);
    }

    #[cfg(any(feature = "lookup-tables", feature = "astronomical"))]
    #[test]
    fn test_add_days_across_month() {
        // 2077 Bhadra (month 5) has 31 days
        let date = NepaliDate::new(2077, 5, 28).unwrap();
        let new_date = date.add_days(5).unwrap();
        assert_eq!(new_date.year, 2077);
        assert_eq!(new_date.month, 6); // Should move to Ashwin
    }

    #[cfg(any(feature = "lookup-tables", feature = "astronomical"))]
    #[test]
    fn test_add_days_across_year() {
        // 2077 Chaitra (month 12) has 31 days
        let date = NepaliDate::new(2077, 12, 30).unwrap();
        let new_date = date.add_days(5).unwrap();
        assert_eq!(new_date.year, 2078);
        assert_eq!(new_date.month, 1);
    }

    #[cfg(any(feature = "lookup-tables", feature = "astronomical"))]
    #[test]
    fn test_add_negative_days() {
        let date = NepaliDate::new(2077, 5, 19).unwrap();
        let new_date = date.add_days(-5).unwrap();
        assert_eq!(new_date.year, 2077);
        assert_eq!(new_date.month, 5);
        assert_eq!(new_date.day, 14);
    }

    #[cfg(any(feature = "lookup-tables", feature = "astronomical"))]
    #[test]
    fn test_add_days_round_trip() {
        let original = NepaliDate::new(2077, 5, 19).unwrap();
        let forward = original.add_days(100).unwrap();
        let back = forward.add_days(-100).unwrap();
        assert_eq!(original, back);
    }
}
