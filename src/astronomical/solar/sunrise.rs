//! Sunrise in Kathmandu, the moment whose tithi a printed calendar gives for a day

use super::position::SolarCalculator;
use crate::astronomical::core::{constants::*, JulianDay};

/// Altitude of the Sun's centre at sunrise, with refraction and the radius of its disc
const SUNRISE_ALTITUDE: f64 = -0.833;

/// Sunrise in Kathmandu on an AD date, as a Julian Day in UTC. Good to about a minute.
pub fn kathmandu_sunrise(year: i32, month: u8, day: u8) -> JulianDay {
    let noon = JulianDay::from_gregorian(year, month, day, 12.0 - NEPAL_LONGITUDE / 15.0);
    let anomaly = SolarCalculator::mean_anomaly(noon) * DEG_TO_RAD;
    let sun = SolarCalculator::apparent_longitude(noon) * DEG_TO_RAD;
    let latitude = NEPAL_LATITUDE * DEG_TO_RAD;

    // The Sun is highest a few minutes before or after mean noon.
    let transit = noon.add_days(0.0053 * anomaly.sin() - 0.0069 * (2.0 * sun).sin());
    let declination = (sun.sin() * (OBLIQUITY_J2000 * DEG_TO_RAD).sin()).asin();
    let hour_angle = (((SUNRISE_ALTITUDE * DEG_TO_RAD).sin() - latitude.sin() * declination.sin())
        / (latitude.cos() * declination.cos()))
    .acos();

    transit.add_days(-hour_angle * RAD_TO_DEG / FULL_CIRCLE)
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::astronomical::core::time::utc_to_npt;

    /// Hour of sunrise in Nepal time
    fn hour(year: i32, month: u8, day: u8) -> f64 {
        let (y, m, d, hour) = utc_to_npt(kathmandu_sunrise(year, month, day)).to_gregorian();
        assert_eq!((y, m, d), (year, month, day));
        hour
    }

    #[test]
    fn test_sunrise_through_the_year() {
        // Hours from an ephemeris (PyEphem)
        for (date, expected) in EXPECTED {
            assert!(
                (hour(date.0, date.1, date.2) - expected).abs() < 0.04,
                "{:?}",
                date
            );
        }
    }

    const EXPECTED: [((i32, u8, u8), f64); 4] = [
        ((2026, 3, 20), 6.130),
        ((2026, 6, 21), 5.138),
        ((2026, 9, 23), 5.871),
        ((2027, 1, 2), 6.906),
    ];
}
