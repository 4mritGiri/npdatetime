//! Where the sun is in the sky of Kathmandu, the twilight of a day, and the equinoxes and solstices

use crate::astronomical::core::time::{npt_to_utc, utc_to_dynamical};
use crate::astronomical::core::{JulianDay, constants::*};
use crate::astronomical::moon::{altitude, azimuth, on_equator, star_time};
use crate::astronomical::panchang::{Name, day_number, name};
use crate::astronomical::solar::sunrise::{SUNRISE_ALTITUDE, obliquity, sun_way};
use crate::astronomical::solar::vsop87::Vsop87Calculator;
use crate::core::error::Result;

/// The sun at a moment, seen from Kathmandu. Angles are in degrees.
///
/// # Examples
/// ```
/// use npdatetime::astronomical::Sun;
/// use npdatetime::astronomical::core::JulianDay;
///
/// // January 2, 2027, 17:57:58 in Nepal
/// let sun = Sun::at(JulianDay(2461408.009005));
/// assert_eq!((sun.azimuth.round(), sun.altitude.round()), (248.0, -8.0));
/// ```
#[derive(Debug, Clone, Copy, PartialEq)]
pub struct Sun {
    /// From north by east: 90 is east, 180 south
    pub azimuth: f64,
    /// Of its centre over the horizon, with the bending of light by the air. Below 0 it is down.
    pub altitude: f64,
    /// From the centre of the Earth, in kilometres
    pub distance: f64,
}

impl Sun {
    pub fn at(jd: JulianDay) -> Self {
        let even = utc_to_dynamical(jd);
        let distance = Vsop87Calculator::earth_sun_distance(even) * AU_KM;
        let (ascension, declination) = on_equator(
            Vsop87Calculator::sun_apparent_longitude(even) * DEG_TO_RAD,
            0.0,
            obliquity(even) * DEG_TO_RAD,
        );
        let hour_angle = star_time(jd) - ascension;
        Sun {
            azimuth: azimuth(declination, hour_angle),
            altitude: altitude(declination, hour_angle, distance),
            distance,
        }
    }
}

/// The light of a day in Kathmandu. All moments are in UTC.
///
/// Dawn and dusk have three parts each. In civil twilight one can read outside, in nautical twilight the horizon is still
/// seen, and at the end of astronomical twilight the sky is fully dark.
#[derive(Debug, Clone, Copy, PartialEq)]
pub struct SunDay {
    /// The sun is 18 degrees below the horizon: the first light
    pub astronomical_dawn: JulianDay,
    /// 12 degrees below
    pub nautical_dawn: JulianDay,
    /// 6 degrees below
    pub civil_dawn: JulianDay,
    pub sunrise: JulianDay,
    /// The sun is highest. Most days this is not at 12 o'clock.
    pub noon: JulianDay,
    pub sunset: JulianDay,
    pub civil_dusk: JulianDay,
    pub nautical_dusk: JulianDay,
    pub astronomical_dusk: JulianDay,
}

impl SunDay {
    /// The light of an AD date
    ///
    /// # Examples
    /// ```
    /// use npdatetime::astronomical::SunDay;
    /// use npdatetime::astronomical::core::time::npt_text;
    ///
    /// let day = SunDay::of_day(2027, 1, 2).unwrap();
    /// assert_eq!(&npt_text(day.noon)[11..16], "12:07");
    /// ```
    pub fn of_day(year: i32, month: u8, day: u8) -> Result<Self> {
        let day = day_number(year, month, day)?;
        let (astronomical_dawn, _, astronomical_dusk) = sun_way(day, -18.0);
        let (nautical_dawn, _, nautical_dusk) = sun_way(day, -12.0);
        let (civil_dawn, _, civil_dusk) = sun_way(day, -6.0);
        let (sunrise, noon, sunset) = sun_way(day, SUNRISE_ALTITUDE);
        Ok(SunDay {
            astronomical_dawn,
            nautical_dawn,
            civil_dawn,
            sunrise,
            noon,
            sunset,
            civil_dusk,
            nautical_dusk,
            astronomical_dusk,
        })
    }
}

/// An equinox or a solstice
#[derive(Debug, Clone, Copy, PartialEq)]
pub struct Season {
    pub name: Name,
    /// The moment in UTC
    pub at: JulianDay,
}

const SEASONS: [Name; 4] = [
    name("March equinox", "वसन्त विषुव"),
    name("June solstice", "ग्रीष्म अयनान्त"),
    name("September equinox", "शरद विषुव"),
    name("December solstice", "शीत अयनान्त"),
];

/// The equinoxes and solstices of an AD year
///
/// # Examples
/// ```
/// use npdatetime::astronomical::{core::time::npt_text, seasons};
///
/// let [march, ..] = seasons(2027);
/// assert_eq!(&npt_text(march.at)[..10], "2027-03-21");
/// ```
pub fn seasons(year: i32) -> [Season; 4] {
    let begin = npt_to_utc(JulianDay::from_gregorian(year, 1, 1, 0.0));
    core::array::from_fn(|i| {
        let target = 90.0 * i as f64;
        let mut at = begin.add_days(79.0 + 92.0 * i as f64);
        for _ in 0..20 {
            let sun = Vsop87Calculator::sun_apparent_longitude(utc_to_dynamical(at));
            let left = (target - sun + 180.0).rem_euclid(FULL_CIRCLE) - 180.0;
            at = at.add_days(left / FULL_CIRCLE * TROPICAL_YEAR);
            if left.abs() < 1e-6 {
                break;
            }
        }
        Season {
            name: SEASONS[i],
            at,
        }
    })
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::astronomical::core::time::npt_text;

    fn clock(jd: JulianDay) -> String {
        npt_text(jd)[11..].to_string()
    }
    /// Seconds between a moment and a time on the clock
    fn off(jd: JulianDay, expected: &str) -> i32 {
        let seconds = |x: &str| {
            x.split(':')
                .fold(0, |sum, part| sum * 60 + part.parse::<i32>().unwrap())
        };
        (seconds(&clock(jd)) - seconds(expected)).abs()
    }

    #[test]
    fn test_the_sun_beside_an_ephemeris() {
        // PyEphem for Kathmandu: moment, azimuth, altitude, kilometres
        for (jd, azimuth, altitude, distance) in [
            (2461408.0090046297, 248.494, -8.439, 147_105_627.0),
            (2433468.25, 353.127, -39.177, 152_102_508.0),
            (2461201.625, 84.449, 45.310, 151_862_916.0),
            (2467898.1458333335, 292.338, -47.561, 149_413_482.0),
        ] {
            let sun = Sun::at(JulianDay(jd));
            assert!((sun.azimuth - azimuth).abs() < 0.03, "{sun:?}");
            assert!((sun.altitude - altitude).abs() < 0.03, "{sun:?}");
            assert!((sun.distance - distance).abs() < 20_000.0, "{sun:?}");
        }
    }

    #[test]
    fn test_twilight_beside_an_ephemeris() {
        // PyEphem, from the first light to the last, and when the sun is highest
        for ((year, month, day), times, noon) in [
            (
                (2027, 1, 2),
                [
                    "05:31:21", "05:59:56", "06:29:03", "06:54:39", "17:20:27", "17:46:04",
                    "18:15:10", "18:43:45",
                ],
                "12:07:30",
            ),
            (
                (2027, 3, 21),
                [
                    "04:49:17", "05:16:39", "05:43:51", "06:07:11", "18:15:14", "18:38:37",
                    "19:05:51", "19:33:16",
                ],
                "12:11:00",
            ),
            (
                (2026, 7, 2),
                [
                    "03:39:21", "04:13:15", "04:45:17", "05:11:49", "19:03:33", "19:30:04",
                    "20:02:04", "20:35:56",
                ],
                "12:07:45",
            ),
        ] {
            let of = SunDay::of_day(year, month, day).unwrap();
            let found = [
                of.astronomical_dawn,
                of.nautical_dawn,
                of.civil_dawn,
                of.sunrise,
                of.sunset,
                of.civil_dusk,
                of.nautical_dusk,
                of.astronomical_dusk,
            ];
            for (jd, expected) in found.into_iter().zip(times) {
                assert!(off(jd, expected) <= 30, "{} {expected}", clock(jd));
            }
            assert!(off(of.noon, noon) <= 10, "{}", clock(of.noon));
        }
    }

    #[test]
    fn test_equinoxes_and_solstices() {
        for (year, expected) in [
            (
                1976,
                [
                    "03-20 17:34:33",
                    "06-21 12:09:22",
                    "09-23 03:33:15",
                    "12-21 23:20:00",
                ],
            ),
            (
                2027,
                [
                    "03-21 02:09:32",
                    "06-21 19:55:50",
                    "09-23 11:46:33",
                    "12-22 08:26:53",
                ],
            ),
        ] {
            for (season, expected) in seasons(year).into_iter().zip(expected) {
                let found = npt_text(season.at);
                assert_eq!(found[5..10], expected[..5]);
                assert!(off(season.at, &expected[6..]) < 300, "{found} {expected}");
            }
        }
        for year in [1, 1500, 9999] {
            let all = seasons(year).map(|x| npt_text(x.at));
            assert!(
                all.iter().all(|x| x.starts_with(&format!("{year:04}-"))),
                "{all:?}"
            );
        }
    }
}
