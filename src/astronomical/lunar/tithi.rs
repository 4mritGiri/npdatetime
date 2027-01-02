//! Tithi calculation (Lunar day)
//!
//! Tithi is determined by the elongation of the Moon from the Sun.
//! Each Tithi corresponds to 12° of increasing elongation.

use super::elp2000::Elp2000Calculator;
use crate::astronomical::core::{
    JulianDay, constants::SYNODIC_MONTH, newton_raphson::NewtonRaphsonSolver,
};
use crate::astronomical::solar::position::SolarCalculator;
use crate::astronomical::solar::sunrise::kathmandu_sunrise;

/// Tithi names in order
pub const TITHI_NAMES: [&str; 30] = [
    "Pratipada",
    "Dwitiya",
    "Tritiya",
    "Chaturthi",
    "Panchami",
    "Shashthi",
    "Saptami",
    "Ashtami",
    "Navami",
    "Dashami",
    "Ekadashi",
    "Dwadashi",
    "Trayodashi",
    "Chaturdashi",
    "Purnima",
    "Pratipada",
    "Dwitiya",
    "Tritiya",
    "Chaturthi",
    "Panchami",
    "Shashthi",
    "Saptami",
    "Ashtami",
    "Navami",
    "Dashami",
    "Ekadashi",
    "Dwadashi",
    "Trayodashi",
    "Chaturdashi",
    "Amavasya",
];

/// Paksha (Lunar fortnight)
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Paksha {
    Shukla,  // Waxing (Bright)
    Krishna, // Waning (Dark)
}

impl std::fmt::Display for Paksha {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        match self {
            Paksha::Shukla => write!(f, "Shukla"),
            Paksha::Krishna => write!(f, "Krishna"),
        }
    }
}

/// Information about a Tithi
#[derive(Debug, Clone, Copy)]
pub struct Tithi {
    pub index: u8, // 1 to 30
    pub paksha: Paksha,
    pub elongation: f64,
}

impl Tithi {
    pub fn name(&self) -> &str {
        TITHI_NAMES[self.index as usize - 1]
    }

    /// Create Tithi from elongation (0 to 360)
    pub fn from_elongation(elongation: f64) -> Self {
        let elongation = elongation.rem_euclid(360.0);
        let index = (elongation / 12.0).floor() as u8 + 1;
        let paksha = if index <= 15 {
            Paksha::Shukla
        } else {
            Paksha::Krishna
        };

        Self {
            index: index.min(30),
            paksha,
            elongation,
        }
    }
}

pub struct TithiCalculator;

/// The positions are for dynamical time, which is about 70 seconds ahead of UTC
const DELTA_T_DAYS: f64 = 70.0 / 86400.0;

impl TithiCalculator {
    /// The Tithi of an AD date: the one at sunrise in Kathmandu, as in a printed calendar
    pub fn of_day(year: i32, month: u8, day: u8) -> Tithi {
        Self::get_tithi(kathmandu_sunrise(year, month, day))
    }

    /// Calculate the current Tithi at a given Julian Day (UTC)
    pub fn get_tithi(jd: JulianDay) -> Tithi {
        let jd = jd.add_days(DELTA_T_DAYS);
        let sun_long = SolarCalculator::apparent_longitude(jd);
        let moon_long = Elp2000Calculator::apparent_longitude(jd);

        let elongation = (moon_long - sun_long).rem_euclid(360.0);
        Tithi::from_elongation(elongation)
    }

    /// Find the ending time (Julian Day) of a specific Tithi
    pub fn find_tithi_end(target_index: u8, approx_jd: JulianDay) -> Result<JulianDay, String> {
        let target_elongation = (target_index as f64) * 12.0;

        let f = |jd: f64| {
            let tithi = Self::get_tithi(JulianDay(jd));
            let mut diff = tithi.elongation - target_elongation;

            // Normalize to [-180, 180] for root finding
            diff = (diff + 180.0).rem_euclid(360.0) - 180.0;
            diff
        };

        let solver = NewtonRaphsonSolver::new(50, 1e-8);
        match solver.solve_numerical(f, approx_jd.0, 0.001) {
            Ok(jd_end) => Ok(JulianDay(jd_end)),
            Err(e) => Err(format!("Newton-Raphson failed: {:?}", e)),
        }
    }

    /// Find the first New Moon (Amavasya end) after the given Julian Day
    pub fn find_next_new_moon(jd: JulianDay) -> Result<JulianDay, String> {
        let ahead = (360.0 - Self::get_tithi(jd).elongation) / 360.0 * SYNODIC_MONTH;
        let new_moon = Self::find_tithi_end(0, jd.add_days(ahead))?;
        if new_moon.0 > jd.0 + 0.001 {
            return Ok(new_moon);
        }
        // `jd` is itself a New Moon, or just after one
        Self::find_tithi_end(0, new_moon.add_days(SYNODIC_MONTH))
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    /// Poush 2083 (from 16 December 2026) as printed by Hamro Patro. On 10 January,
    /// left out here as 0, the tithi changes close to sunrise and calendars differ.
    #[test]
    fn test_tithi_of_a_printed_month() {
        let printed = [
            7, 8, 9, 10, 11, 12, 13, 14, 15, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29,
            30, 1, 2, 0, 3, 4, 5, 6,
        ];
        for (i, expected) in printed.into_iter().enumerate().filter(|(_, x)| *x != 0) {
            let (month, day) = if i < 16 { (12, 16 + i) } else { (1, i - 15) };
            let year = if month == 12 { 2026 } else { 2027 };
            let tithi = TithiCalculator::of_day(year, month, day as u8);
            assert_eq!(tithi.index, expected, "{}-{}-{}", year, month, day);
        }
    }

    #[test]
    fn test_time_of_full_moon() {
        // 24 December 2026, 01:28 UTC
        let near = JulianDay::from_gregorian(2026, 12, 24, 0.0);
        let full = TithiCalculator::find_tithi_end(15, near).unwrap();
        let expected = JulianDay::from_gregorian(2026, 12, 24, 1.0 + 28.0 / 60.0);
        assert!(full.diff_days(&expected).abs() < 3.0 / 1440.0);
    }

    #[test]
    fn test_next_new_moon_skips_none() {
        let mut moon = JulianDay::from_gregorian(2020, 1, 1, 0.0);
        for _ in 0..200 {
            let next = TithiCalculator::find_next_new_moon(moon).unwrap();
            assert!(next.0 > moon.0 && next.0 - moon.0 < 29.9);
            // any day in between leads to the same one
            let between = moon.add_days(1.0 + (next.0 * 7.0) % 27.0);
            let again = TithiCalculator::find_next_new_moon(between).unwrap();
            assert!(again.diff_days(&next).abs() < 0.001);
            moon = next;
        }
    }
}
