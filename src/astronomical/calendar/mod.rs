//! Bikram Sambat astronomical calendar logic
//!
//! Combines solar and lunar calculations to provide the full structure of a BS year.

pub mod bs_date;
pub mod leap_month;
pub mod month_calculator;
pub mod synchronization;

pub use bs_date::BsDate;
pub use leap_month::{AdhikaMasa, LeapMonthDetector};
pub use month_calculator::SolarMonthCalculator;
pub use synchronization::{CalendarSynchronizer, MonthDetail};

/// Information about a full Bikram Sambat year
#[derive(Debug, Clone)]
pub struct YearInfo {
    pub bs_year: i32,
    /// Length of each month (12 entries)
    pub month_lengths: Vec<u8>,
    /// Any detected leap months in this year
    pub leap_months: Vec<AdhikaMasa>,
}

/// Main calendar calculator
pub struct BsCalendar;

impl BsCalendar {
    pub fn new() -> Self {
        BsCalendar {}
    }

    /// Get the structure of a given BS year
    pub fn get_year_info(&self, bs_year: i32) -> Result<YearInfo, String> {
        let month_lengths = SolarMonthCalculator::calculate_month_lengths(bs_year)?;
        let leap_months = LeapMonthDetector::find_adhika_masa(bs_year)?;

        Ok(YearInfo {
            bs_year,
            month_lengths,
            leap_months,
        })
    }

    /// Calculate month length astronomically
    pub fn calculate_month_days(&self, year: i32, month: u8) -> u8 {
        if !(1..=12).contains(&month) {
            return 0;
        }

        match SolarMonthCalculator::month_starts(year) {
            Ok(starts) => (starts[month as usize] - starts[month as usize - 1]) as u8,
            Err(_) => 0, // Fallback or handle error
        }
    }
}

impl Default for BsCalendar {
    fn default() -> Self {
        Self::new()
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_year_2081_structure() {
        let cal = BsCalendar::new();
        let info = cal.get_year_info(2081).unwrap();

        assert_eq!(info.bs_year, 2081);
        assert_eq!(info.month_lengths.len(), 12);

        // Baisakh 2081 (starting April 13, 2024)
        assert_eq!(info.month_lengths[0], 31);

        // Total days in a year should be 365 or 366
        let total_days: u32 = info.month_lengths.iter().map(|&x| x as u32).sum();
        assert!(total_days == 365 || total_days == 366);
    }

    #[test]
    fn test_adhika_masa() {
        // (BS year, month); the years around them have none
        let expected = [
            (2072, 3),
            (2075, 2),
            (2077, 6),
            (2080, 4),
            (2083, 2),
            (2085, 12),
        ];
        let cal = BsCalendar::new();
        let found: Vec<(i32, u8)> = (2070..=2086)
            .flat_map(|year| {
                cal.get_year_info(year)
                    .unwrap()
                    .leap_months
                    .into_iter()
                    .map(move |m| (year, m.month_index))
            })
            .collect();
        assert_eq!(found, expected);
    }

    #[test]
    fn test_month_starts_stay_near_the_official_calendar() {
        use crate::NepaliDate;
        use crate::astronomical::BsDate;
        let mut same = 0;
        for year in 1975..=2100 {
            for month in 1..=12 {
                let (y, m, d) = NepaliDate::new(year, month, 1)
                    .unwrap()
                    .to_gregorian()
                    .unwrap();
                let date = BsDate::from_gregorian(y, m, d).unwrap();
                let first = date.month == month && date.day == 1;
                same += first as u32;
                let near = first || (date.month == month && date.day == 2) || date.day >= 29;
                assert!(near, "{}-{} is {}", year, month, date);
            }
        }
        // The official calendar follows the Surya Siddhanta, so not all are the same.
        assert!(same * 100 / 1512 >= 74, "{} of 1512", same);
    }
}
