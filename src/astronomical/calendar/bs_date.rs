use crate::astronomical::calendar::SolarMonthCalculator;
use crate::astronomical::core::JulianDay;
use crate::astronomical::core::time::{npt_to_utc, utc_to_npt};
use crate::core::date::{days_to_gregorian, gregorian_to_days};
use crate::core::error::{NpdatetimeError, Result};
use std::fmt;

/// Represents a date in the astronomical Bikram Sambat calendar
#[cfg(feature = "serde")]
use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Copy, PartialEq, Eq, PartialOrd, Ord)]
#[cfg_attr(feature = "serde", derive(Serialize, Deserialize))]
pub struct BsDate {
    pub year: i32,
    pub month: u8,
    pub day: u8,
}

fn month_starts(year: i32) -> Result<[i64; 13]> {
    SolarMonthCalculator::month_starts(year).map_err(NpdatetimeError::CalculationError)
}

impl BsDate {
    /// Creates a new astronomical BS date
    pub fn new(year: i32, month: u8, day: u8) -> Result<Self> {
        if !(1..=12).contains(&month) {
            return Err(NpdatetimeError::InvalidDate(format!(
                "Month must be between 1 and 12, got {}",
                month
            )));
        }

        let starts = month_starts(year)?;
        let max_day = (starts[month as usize] - starts[month as usize - 1]) as u8;
        if day < 1 || day > max_day {
            return Err(NpdatetimeError::InvalidDate(format!(
                "Day must be between 1 and {}, got {}",
                max_day, day
            )));
        }

        Ok(BsDate { year, month, day })
    }

    /// Convert Julian Day to BS Date
    pub fn from_julian_day(jd: JulianDay) -> Result<Self> {
        Self::from_day(utc_to_npt(jd).day())
    }

    /// The date of a day that has its number from `gregorian_to_days`
    pub(crate) fn from_day(day: i64) -> Result<Self> {
        // BS is 57 years ahead from Baisakh, which begins in April in our time
        let mut year = days_to_gregorian(day).0 + 57;
        let mut starts = month_starts(year)?;
        if day < starts[0] {
            year -= 1;
            starts = month_starts(year)?;
        }
        let month = starts.partition_point(|&start| start <= day).min(12);
        Ok(BsDate {
            year,
            month: month as u8,
            day: (day - starts[month - 1] + 1) as u8,
        })
    }

    /// Convert BS Date to Julian Day (noon in NPT)
    pub fn to_julian_day(&self) -> Result<JulianDay> {
        let first = month_starts(self.year)?[self.month as usize - 1];
        Ok(npt_to_utc(JulianDay::from_day(
            first + i64::from(self.day) - 1,
            12.0,
        )))
    }

    pub fn to_gregorian(&self) -> Result<(i32, u8, u8)> {
        let jd = self.to_julian_day()?;
        let (y, m, d, _) = utc_to_npt(jd).to_gregorian();
        Ok((y, m, d))
    }

    pub fn from_gregorian(year: i32, month: u8, day: u8) -> Result<Self> {
        Self::from_day(gregorian_to_days(year, month, day))
    }
}

impl fmt::Display for BsDate {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        write!(f, "{}-{:02}-{:02}", self.year, self.month, self.day)
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_bs_date_creation() {
        let date = BsDate::new(2081, 1, 1).unwrap();
        assert_eq!(date.year, 2081);
        assert_eq!(date.month, 1);
        assert_eq!(date.day, 1);
    }

    #[test]
    fn test_conversion_round_trip() {
        let original = BsDate::new(2081, 1, 1).unwrap();
        let jd = original.to_julian_day().unwrap();
        let round_trip = BsDate::from_julian_day(jd).unwrap();
        assert_eq!(original, round_trip);
    }

    #[test]
    fn test_month_starts_on_the_day_of_its_sankranti() {
        use crate::astronomical::solar::sankranti::SankrantiFinder;
        for year in (1975..=2100).step_by(5) {
            let sankrantis = SankrantiFinder::find_all_in_year(year).unwrap();
            for (i, sankranti) in sankrantis.iter().enumerate() {
                let (y, m, d, _) = utc_to_npt(sankranti.julian_day).to_gregorian();
                let first = BsDate::from_gregorian(y, m, d).unwrap();
                assert_eq!((first.year, first.month, first.day), (year, i as u8 + 1, 1));
                assert_eq!(first.to_gregorian().unwrap(), (y, m, d));
            }
        }
    }

    #[test]
    fn test_specific_date_2081_baisakh_1() {
        // 2081 Baisakh 1 is 2024-04-13
        let date = BsDate::from_gregorian(2024, 4, 13).unwrap();
        assert_eq!(date.year, 2081);
        assert_eq!(date.month, 1);
        assert_eq!(date.day, 1);
    }

    #[test]
    fn test_any_year_has_every_day_once() {
        for year in [1, 57, 500, 1639, 1974, 2101, 5000, 9999] {
            let mut day = month_starts(year).unwrap()[0];
            for (i, length) in SolarMonthCalculator::calculate_month_lengths(year)
                .unwrap()
                .into_iter()
                .enumerate()
            {
                assert!((29..=32).contains(&length));
                for d in [1, length] {
                    let date = BsDate::new(year, i as u8 + 1, d).unwrap();
                    assert_eq!(BsDate::from_day(day + i64::from(d) - 1).unwrap(), date);
                    let (y, m, d) = date.to_gregorian().unwrap();
                    assert_eq!(BsDate::from_gregorian(y, m, d).unwrap(), date);
                }
                day += i64::from(length);
            }
            assert_eq!(day, month_starts(year + 1).unwrap()[0]);
        }
    }
}
