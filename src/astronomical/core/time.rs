//! Time conversion utilities
//! Handles conversions between different time scales

use super::constants::*;
use crate::core::date::{days_to_gregorian, gregorian_to_days};

/// Julian Day of the midnight that begins day 0 of `gregorian_to_days`
const DAY_ZERO: f64 = 1721424.5;

/// Julian Day Number
#[derive(Debug, Clone, Copy, PartialEq, PartialOrd)]
pub struct JulianDay(pub f64);

impl JulianDay {
    /// Create from Julian Day number
    pub fn new(jd: f64) -> Self {
        JulianDay(jd)
    }

    /// Convert Gregorian date to Julian Day. Dates before 1582 are in the Gregorian calendar too.
    pub fn from_gregorian(year: i32, month: u8, day: u8, hour: f64) -> Self {
        Self::from_day(gregorian_to_days(year, month, day), hour)
    }

    /// Convert to Gregorian date
    pub fn to_gregorian(&self) -> (i32, u8, u8, f64) {
        let (year, month, day) = days_to_gregorian(self.day());
        let hour = (self.0 + 0.5).rem_euclid(1.0) * 24.0;
        (year, month, day, hour)
    }

    /// An hour of a day that has its number from `gregorian_to_days`
    pub fn from_day(day: i64, hour: f64) -> Self {
        JulianDay(day as f64 + DAY_ZERO + hour / 24.0)
    }

    /// The number of the day, as in `gregorian_to_days`
    pub fn day(&self) -> i64 {
        (self.0 - DAY_ZERO).floor() as i64
    }

    /// Get Julian centuries since J2000.0
    pub fn centuries_since_j2000(&self) -> f64 {
        (self.0 - J2000_0) / DAYS_PER_CENTURY
    }

    /// Add days
    pub fn add_days(&self, days: f64) -> Self {
        JulianDay(self.0 + days)
    }

    /// Difference in days
    pub fn diff_days(&self, other: &JulianDay) -> f64 {
        self.0 - other.0
    }
}

/// Convert UTC to Nepal Time
pub fn utc_to_npt(jd: JulianDay) -> JulianDay {
    jd.add_days(NEPAL_TZ_OFFSET / 24.0)
}

/// Convert Nepal Time to UTC
pub fn npt_to_utc(jd: JulianDay) -> JulianDay {
    jd.add_days(-NEPAL_TZ_OFFSET / 24.0)
}

/// "2027-01-02 14:40:12" in Nepal time, for a Julian Day in UTC
pub fn npt_text(jd: JulianDay) -> String {
    let npt = utc_to_npt(jd).add_days(0.5 / 86400.0);
    let (year, month, day, hour) = npt.to_gregorian();
    let seconds = ((hour * 3600.0) as u32).min(86399);
    format!(
        "{year:04}-{month:02}-{day:02} {:02}:{:02}:{:02}",
        seconds / 3600,
        seconds / 60 % 60,
        seconds % 60
    )
}

/// From UTC to the even time of the positions: how far the turning Earth is behind (delta T).
///
/// After Espenak and Meeus. It was measured for the last centuries; far from today it is an estimate.
pub fn utc_to_dynamical(jd: JulianDay) -> JulianDay {
    let u = (jd.0 - J2000_0) / 365.25;
    let year = 2000.0 + u;
    let far = -20.0 + 32.0 * ((year - 1820.0) / 100.0).powi(2);
    let seconds = if (500.0..1600.0).contains(&year) {
        let c = (year - 1000.0) / 100.0;
        [
            0.0083572073,
            -0.005050998,
            -0.8503463,
            0.319781,
            71.23472,
            -556.01,
            1574.2,
        ]
        .iter()
        .fold(0.0, |sum, k| sum * c + k)
    } else if !(1700.0..2150.0).contains(&year) {
        far
    } else if year < 1900.0 {
        8.0
    } else if year < 2005.0 {
        0.63 * (year - 1900.0)
    } else if year < 2050.0 {
        62.92 + 0.32217 * u + 0.005589 * u * u
    } else {
        far - 0.5628 * (2150.0 - year)
    };
    jd.add_days(seconds / 86400.0)
}

/// Ayanamsha (Chitra Paksha/Lahiri) approximation for Nirayana calculations
pub fn get_ayanamsha(jd: JulianDay) -> f64 {
    let t = jd.centuries_since_j2000();
    // Lahiri Ayanamsha: 23° 51' 25.532" at J2000.0
    // The nutation is in the apparent longitudes, so it must be here too or a sankranti is up to 7 minutes off.
    let nutation = -0.00478 * ((125.04 - 1934.136 * t) * DEG_TO_RAD).sin();
    23.857092 + 1.396971 * t + 0.000308 * t * t + nutation
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_gregorian_to_julian() {
        // January 1, 2000, 12:00 = JD 2451545.0
        let jd = JulianDay::from_gregorian(2000, 1, 1, 12.0);
        assert!((jd.0 - J2000_0).abs() < 0.0001);
    }

    #[test]
    fn test_julian_to_gregorian() {
        let jd = JulianDay(J2000_0);
        let (year, month, day, hour) = jd.to_gregorian();
        assert_eq!(year, 2000);
        assert_eq!(month, 1);
        assert_eq!(day, 1);
        assert!((hour - 12.0).abs() < 0.01);
    }

    #[test]
    fn test_every_day_comes_back() {
        for day in [
            -30000, 0, 365, 577000, 577735, 577736, 577737, 739000, 3_600_000,
        ] {
            let (y, m, d, hour) = JulianDay::from_day(day, 6.0).to_gregorian();
            assert_eq!(gregorian_to_days(y, m, d), day);
            assert!((hour - 6.0).abs() < 1e-4);
        }
    }

    #[test]
    fn test_npt_text_carries_to_the_next_day() {
        let almost = npt_to_utc(JulianDay::from_gregorian(2026, 12, 31, 23.99995));
        assert_eq!(npt_text(almost), "2027-01-01 00:00:00");
    }
}
