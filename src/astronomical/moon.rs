//! Where the moon is in the sky of Kathmandu, and how it looks from there

use crate::astronomical::core::time::{npt_to_utc, utc_to_dynamical};
use crate::astronomical::core::{JulianDay, constants::*};
use crate::astronomical::lunar::{Elp2000Calculator, TithiCalculator};
use crate::astronomical::panchang::Angle;
use crate::astronomical::solar::position::SolarCalculator;
use crate::astronomical::solar::sunrise::obliquity;

/// Radius of the Earth at the latitude of Kathmandu, in kilometres
const EARTH_RADIUS: f64 = 6373.0;
/// Half an hour. The moon is up or down for many hours, so nothing is missed between two looks.
const LOOK: f64 = 1.0 / 48.0;

/// The moon at a moment, seen from Kathmandu. Angles are in degrees and moments in UTC.
///
/// # Examples
/// ```
/// use npdatetime::astronomical::Moon;
/// use npdatetime::astronomical::core::JulianDay;
///
/// // January 2, 2027, 17:35:53 in Nepal
/// let moon = Moon::at(JulianDay(2461407.993669));
/// assert_eq!((moon.azimuth.round(), moon.altitude.round()), (275.0, -59.0));
/// assert!(!moon.up);
/// ```
#[derive(Debug, Clone, Copy, PartialEq)]
pub struct Moon {
    /// From north by east: 90 is east, 180 south
    pub azimuth: f64,
    /// Of its centre over the horizon, with the bending of light by the air. Below 0 it is down.
    pub altitude: f64,
    /// From the centre of the Earth, in kilometres
    pub distance: f64,
    /// How much of it is lit, 0 to 100
    pub lit: f64,
    /// From the sun to the moon, 0 to 360. Below 180 it grows.
    pub elongation: f64,
    /// Where the middle of the lit edge points, from straight up towards the left
    pub lit_edge: f64,
    /// Where the north of the sky points at the moon, from straight up towards the left
    pub north: f64,
    pub next_new: JulianDay,
    pub next_full: JulianDay,
    pub up: bool,
    /// The way over the sky that it is on. When it is down, the next one.
    pub rise: JulianDay,
    pub highest: JulianDay,
    pub highest_altitude: f64,
    pub set: JulianDay,
}

/// Right ascension and declination, in radians
pub(crate) fn on_equator(longitude: f64, latitude: f64, tilt: f64) -> (f64, f64) {
    let ascension =
        (longitude.sin() * tilt.cos() - latitude.tan() * tilt.sin()).atan2(longitude.cos());
    let declination =
        (latitude.sin() * tilt.cos() + latitude.cos() * tilt.sin() * longitude.sin()).asin();
    (ascension, declination)
}

/// Ascension, declination and hour angle of the moon, in radians
fn place(jd: JulianDay) -> (f64, f64, f64) {
    let even = utc_to_dynamical(jd);
    let (ascension, declination) = on_equator(
        Elp2000Calculator::apparent_longitude(even) * DEG_TO_RAD,
        Elp2000Calculator::latitude(even) * DEG_TO_RAD,
        obliquity(even) * DEG_TO_RAD,
    );
    (ascension, declination, star_time(jd) - ascension)
}

/// How far the Earth has turned under the stars of Kathmandu, in radians: the ascension that is in the south
pub(crate) fn star_time(jd: JulianDay) -> f64 {
    // Meeus, formula 12.4
    let hour = 280.46061837 + 360.98564736629 * (jd.0 - J2000_0) + NEPAL_LONGITUDE;
    hour.rem_euclid(FULL_CIRCLE) * DEG_TO_RAD
}

/// The direction from north by east, in degrees
pub(crate) fn azimuth(declination: f64, hour_angle: f64) -> f64 {
    let here = NEPAL_LATITUDE * DEG_TO_RAD;
    let south = hour_angle
        .sin()
        .atan2(hour_angle.cos() * here.sin() - declination.tan() * here.cos());
    (south * RAD_TO_DEG + 180.0).rem_euclid(FULL_CIRCLE)
}

/// Height over the horizon as from the centre of the Earth, in radians
fn height(declination: f64, hour_angle: f64) -> f64 {
    let here = NEPAL_LATITUDE * DEG_TO_RAD;
    (here.sin() * declination.sin() + here.cos() * declination.cos() * hour_angle.cos()).asin()
}

/// Whether the upper edge of the moon is over the horizon
fn is_up(jd: JulianDay) -> bool {
    let (_, declination, hour_angle) = place(jd);
    // At its rise the centre stands at 0.125 degrees: parallax, less refraction and its radius
    height(declination, hour_angle) * RAD_TO_DEG > 0.125
}

/// The moment between `low` and `high` from which on it is as it is at `high`
fn change(mut low: JulianDay, mut high: JulianDay) -> JulianDay {
    let up = is_up(high);
    while high.diff_days(&low).abs() > 1e-5 {
        let middle = low.add_days(high.diff_days(&low) / 2.0);
        if is_up(middle) == up {
            high = middle;
        } else {
            low = middle;
        }
    }
    high
}

/// The first rise or set after `from`, or before it with a `step` below 0
fn next_change(from: JulianDay, step: f64) -> JulianDay {
    let up = is_up(from);
    let mut low = from;
    loop {
        let high = low.add_days(step);
        if is_up(high) != up {
            return change(low, high);
        }
        low = high;
    }
}

/// Moonrise and moonset between midnight and midnight in Nepal
pub(crate) fn moon_times(day: i64) -> (Option<JulianDay>, Option<JulianDay>) {
    let midnight = npt_to_utc(JulianDay::from_day(day, 0.0));
    let (mut rise, mut set) = (None, None);
    let mut was_up = is_up(midnight);
    for i in 1..=48 {
        let now = midnight.add_days(f64::from(i) * LOOK);
        let up = is_up(now);
        if up != was_up {
            let found = change(now.add_days(-LOOK), now);
            *if up { &mut rise } else { &mut set } = Some(found);
        }
        was_up = up;
    }
    (rise, set)
}

/// Height of the centre as it is seen: from the ground, through the air. In degrees.
pub(crate) fn altitude(declination: f64, hour_angle: f64, distance: f64) -> f64 {
    let from_centre = height(declination, hour_angle);
    let seen = (from_centre.sin() - EARTH_RADIUS / distance).atan2(from_centre.cos()) * RAD_TO_DEG;
    if seen < -1.0 {
        return seen;
    }
    // Meeus, formula 16.4
    seen + 1.02 / 60.0 / ((seen + 10.3 / (seen + 5.11)) * DEG_TO_RAD).tan()
}

fn altitude_at(jd: JulianDay) -> f64 {
    moon_place(jd).1
}

/// Azimuth, altitude and distance of the moon. Much quicker than the whole [`Moon`].
pub fn moon_place(jd: JulianDay) -> (f64, f64, f64) {
    let (_, declination, hour_angle) = place(jd);
    let distance = Elp2000Calculator::distance(utc_to_dynamical(jd));
    (
        azimuth(declination, hour_angle),
        altitude(declination, hour_angle, distance),
        distance,
    )
}

impl Moon {
    pub fn at(jd: JulianDay) -> Self {
        let even = utc_to_dynamical(jd);
        let (ascension, declination, hour_angle) = place(jd);
        let distance = Elp2000Calculator::distance(even);
        let here = NEPAL_LATITUDE * DEG_TO_RAD;

        let tilt = obliquity(even) * DEG_TO_RAD;
        let sun = SolarCalculator::apparent_longitude(even) * DEG_TO_RAD;
        let (sun_ascension, sun_declination) = on_equator(sun, 0.0, tilt);
        let apart = sun_ascension - ascension;
        // Meeus, formulas 48.5 and 14.1
        let edge = (sun_declination.cos() * apart.sin()).atan2(
            sun_declination.sin() * declination.cos()
                - sun_declination.cos() * declination.sin() * apart.cos(),
        );
        let turned = hour_angle
            .sin()
            .atan2(here.tan() * declination.cos() - declination.sin() * hour_angle.cos());
        // The angle between the two, which the latitude of the moon keeps from 0 and 180
        let between = (declination.sin() * sun_declination.sin()
            + declination.cos() * sun_declination.cos() * apart.cos())
        .acos();

        let elongation = TithiCalculator::get_tithi(jd).elongation;
        let speed = Angle::Elongation.speed();
        let next = |target: f64| {
            let ahead = (target - elongation).rem_euclid(FULL_CIRCLE) / speed;
            let found = Angle::Elongation.when(target, jd.add_days(ahead));
            if found > jd {
                found
            } else {
                Angle::Elongation.when(target, found.add_days(SYNODIC_MONTH))
            }
        };

        let up = is_up(jd);
        let rise = next_change(jd, if up { -LOOK } else { LOOK });
        let set = next_change(if up { jd } else { rise.add_days(LOOK) }, LOOK);
        let (mut from, mut to) = (rise, set);
        while to.diff_days(&from) > 1e-4 {
            let third = to.diff_days(&from) / 3.0;
            if altitude_at(from.add_days(third)) < altitude_at(to.add_days(-third)) {
                from = from.add_days(third);
            } else {
                to = to.add_days(-third);
            }
        }
        let degrees = |x: f64| (x * RAD_TO_DEG).rem_euclid(FULL_CIRCLE);

        Moon {
            azimuth: azimuth(declination, hour_angle),
            altitude: altitude(declination, hour_angle, distance),
            distance,
            lit: 50.0 - 50.0 * between.cos(),
            elongation,
            lit_edge: degrees(edge - turned),
            north: degrees(-turned),
            next_new: next(0.0),
            next_full: next(180.0),
            up,
            rise,
            highest: from,
            highest_altitude: altitude_at(from),
            set,
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::astronomical::core::time::npt_text;
    use crate::astronomical::panchang::{phase_name, tithi_name};

    /// A moment of January 2027, by the clock of Nepal
    fn january(day: u8, hour: f64) -> JulianDay {
        npt_to_utc(JulianDay::from_gregorian(2027, 1, day, hour))
    }
    fn clock(jd: JulianDay) -> String {
        npt_text(jd.add_days(30.0 / 86400.0))[5..16].to_string()
    }

    #[test]
    fn test_the_moon_of_an_evening() {
        // timeanddate.com for Kathmandu, January 2, 2027, 17:35:53: direction 275.14, altitude -58.62,
        // distance 398,053 km, 24.2% lit, new moon on the 8th at 2:09, full on the 22nd at 18:02, moonrise at 3:00
        let moon = Moon::at(january(2, 17.0 + 35.0 / 60.0 + 53.0 / 3600.0));
        assert!((moon.azimuth - 275.14).abs() < 0.1);
        assert!((moon.altitude + 58.62).abs() < 0.1);
        assert!((moon.distance - 398_053.0).abs() < 50.0);
        assert!((moon.lit - 24.2).abs() < 0.3);
        assert_eq!(clock(moon.next_new), "01-08 02:09");
        assert_eq!(clock(moon.next_full), "01-22 18:02");
        assert!(moon.rise.diff_days(&january(3, 3.0)).abs() < 2.0 / 1440.0);
        assert!(!moon.up);
    }

    #[test]
    fn test_the_way_over_the_sky() {
        for hour in 0..24 * 60 {
            let now = january(1, f64::from(hour));
            let moon = Moon::at(now);
            assert!(moon.rise < moon.highest && moon.highest < moon.set);
            assert!((9.0..15.5).contains(&(moon.set.diff_days(&moon.rise) * 24.0)));
            assert_eq!(moon.up, moon.rise <= now && now < moon.set);
            assert!(moon.altitude <= moon.highest_altitude + 0.01 || !moon.up);
            // At its rise the centre is seen a quarter of a degree, the radius of the moon, below the horizon
            assert!((moon.altitude + 0.25).abs() < 0.1 || moon.up == (moon.altitude > -0.25));
            assert!(moon.next_new > now && moon.next_full > now);
            assert!(moon.next_new.diff_days(&now) < 29.9 && moon.next_full.diff_days(&now) < 29.9);
        }
    }

    #[test]
    fn test_names() {
        let names = |x| (phase_name(x).en, tithi_name(x).en);
        assert_eq!(names(359.0), ("New moon", "Aunsi"));
        assert_eq!(names(3.0), ("New moon", "Shukla Pratipada"));
        assert_eq!(names(50.0), ("Waxing crescent", "Shukla Panchami"));
        assert_eq!(names(162.5), ("Waxing gibbous", "Shukla Chaturdashi"));
        assert_eq!(names(180.0), ("Full moon", "Krishna Pratipada"));
        assert_eq!(names(300.0).0, "Waning crescent");
    }
}
