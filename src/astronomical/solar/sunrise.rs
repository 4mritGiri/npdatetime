//! Sunrise in Kathmandu, the moment whose tithi a printed calendar gives for a day

use super::position::SolarCalculator;
use crate::astronomical::core::{JulianDay, constants::*, time::utc_to_dynamical};
use crate::core::date::gregorian_to_days;

/// Altitude of the Sun's centre at sunrise, with refraction and the radius of its disc
pub(crate) const SUNRISE_ALTITUDE: f64 = -0.833;

/// Sunrise in Kathmandu on an AD date, as a Julian Day in UTC. Good to less than a minute.
pub fn kathmandu_sunrise(year: i32, month: u8, day: u8) -> JulianDay {
    sun_times(gregorian_to_days(year, month, day)).0
}

/// Sunset in Kathmandu on an AD date, as a Julian Day in UTC
pub fn kathmandu_sunset(year: i32, month: u8, day: u8) -> JulianDay {
    sun_times(gregorian_to_days(year, month, day)).1
}

/// Sunrise and sunset of a day that has its number from `gregorian_to_days`
pub(crate) fn sun_times(day: i64) -> (JulianDay, JulianDay) {
    let (rise, _, set) = sun_way(day, SUNRISE_ALTITUDE);
    (rise, set)
}

/// When the centre of the sun goes up through `altitude` on a day, when it is highest, and when it goes down again
pub(crate) fn sun_way(day: i64, altitude: f64) -> (JulianDay, JulianDay, JulianDay) {
    let noon = JulianDay::from_day(day, 12.0 - NEPAL_LONGITUDE / 15.0);
    let jd = utc_to_dynamical(noon);
    let sun = SolarCalculator::apparent_longitude(jd) * DEG_TO_RAD;
    let tilt = obliquity(jd) * DEG_TO_RAD;
    let latitude = NEPAL_LATITUDE * DEG_TO_RAD;

    // The Sun is highest when its mean longitude, less its right ascension, has been made good (Meeus, chapter 28).
    let ascension = (tilt.cos() * sun.sin()).atan2(sun.cos()) * RAD_TO_DEG;
    let ahead = SolarCalculator::mean_longitude(jd) - 0.0057183 - ascension;
    let transit = noon.add_days(-((ahead + 180.0).rem_euclid(FULL_CIRCLE) - 180.0) / FULL_CIRCLE);

    let declination = (sun.sin() * tilt.sin()).asin();
    let hour_angle = (((altitude * DEG_TO_RAD).sin() - latitude.sin() * declination.sin())
        / (latitude.cos() * declination.cos()))
    .acos();
    let half_day = hour_angle * RAD_TO_DEG / FULL_CIRCLE;
    (
        transit.add_days(-half_day),
        transit,
        transit.add_days(half_day),
    )
}

/// The tilt of the Earth's axis, in degrees
pub(crate) fn obliquity(jd: JulianDay) -> f64 {
    OBLIQUITY_J2000 - 0.0130042 * jd.centuries_since_j2000()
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
                (hour(date.0, date.1, date.2) - expected).abs() < 0.01,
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
