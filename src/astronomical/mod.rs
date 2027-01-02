//! Astronomical calculation approach (optional)
//!
//! Provides high-precision calculations for solar and lunar events.

pub mod calendar;
pub mod core;
pub mod festivals;
pub mod fields;
pub mod lunar;
pub mod moon;
pub mod panchang;
pub mod sky;
pub mod solar;
pub mod sun;

pub use calendar::BsCalendar as AstronomicalCalendar;
pub use calendar::BsDate;
pub use festivals::{BsYear, Festival, festivals};
pub use lunar::tithi::TithiCalculator;
pub use moon::Moon;
pub use panchang::Panchang;
pub use sky::{Planet, planets};
pub use solar::sankranti::SankrantiFinder;
pub use sun::{Season, Sun, SunDay, seasons};
