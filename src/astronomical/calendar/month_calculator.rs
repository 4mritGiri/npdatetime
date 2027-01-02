//! Solar month calculator for Bikram Sambat
//!
//! Determines month lengths by finding the days of consecutive
//! Sankrantis in Nepal Local Time (UTC+5:45).

use crate::astronomical::core::time::utc_to_npt;
use crate::astronomical::solar::sankranti::SankrantiFinder;

pub struct SolarMonthCalculator;

impl SolarMonthCalculator {
    /// The day on which each month of a BS year begins, and the next year: 13 numbers as in
    /// `gregorian_to_days`. A month begins on the day of its Sankranti.
    pub fn month_starts(bs_year: i32) -> Result<[i64; 13], String> {
        let sankrantis = SankrantiFinder::find_all_in_year(bs_year)?;
        let next = SankrantiFinder::find_sankranti(0, sankrantis[11].julian_day.add_days(25.0))?;
        let mut starts = [utc_to_npt(next.julian_day).day(); 13];
        for (start, sankranti) in starts.iter_mut().zip(&sankrantis) {
            *start = utc_to_npt(sankranti.julian_day).day();
        }
        Ok(starts)
    }

    /// Calculate the lengths of all 12 months for a given BS year
    ///
    /// Returns a vector of 12 integers representing the number of days in each month
    /// (Baisakh, Jestha, ..., Chaitra)
    pub fn calculate_month_lengths(bs_year: i32) -> Result<Vec<u8>, String> {
        let starts = Self::month_starts(bs_year)?;
        Ok(starts.windows(2).map(|x| (x[1] - x[0]) as u8).collect())
    }
}
