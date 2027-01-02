//! One description of a result for all languages: each binding turns these values into its own

use crate::astronomical::core::JulianDay;

/// A value of a [`Fields`] list
#[derive(Debug, Clone, PartialEq)]
pub enum Value {
    /// There is none, such as a moonset on a day without one
    None,
    Flag(bool),
    Number(i64),
    Text(&'static str),
    /// A moment in UTC
    Time(JulianDay),
    /// Year, month and day
    Date(i32, u8, u8),
    Map(Fields),
    List(Vec<Value>),
}

/// Names and values, in the order in which they are best shown
pub type Fields = Vec<(&'static str, Value)>;
