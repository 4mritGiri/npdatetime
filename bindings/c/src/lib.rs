//! npdatetime for languages that can call C. The functions are described in include/npdatetime.h.
//!
//! A date is passed as three numbers. A function that can fail returns NULL, or the reason as text, and writes
//! its result through the last argument. Nothing is kept between calls, so any thread may call anything.

#[cfg(feature = "java")]
mod java;

use std::ffi::{CStr, CString, c_char, c_int};
use std::panic::{AssertUnwindSafe, catch_unwind};
use std::ptr::null_mut;

use npdatetime::astronomical::core::time::npt_text;
use npdatetime::astronomical::fields::{Fields, Value};
use npdatetime::astronomical::{BsYear, Panchang};
use npdatetime::{Calendar, NepaliDate};

pub(crate) type Answer<T> = Result<T, String>;

pub(crate) fn text(error: impl ToString) -> String {
    error.to_string()
}

fn small(name: &str, value: c_int) -> Answer<u8> {
    u8::try_from(value).map_err(|_| format!("Invalid {name}: {value}"))
}

/// Later years are calculated one by one, so a wrong number must not keep the caller waiting.
const LAST_YEAR: c_int = 9999;

fn in_range(year: c_int) -> Answer<c_int> {
    if year > LAST_YEAR {
        return Err(format!("Out of range: Year {year} is after {LAST_YEAR}"));
    }
    Ok(year)
}

pub(crate) fn bs(year: c_int, month: c_int, day: c_int) -> Answer<NepaliDate> {
    NepaliDate::new(in_range(year)?, small("month", month)?, small("day", day)?).map_err(text)
}

pub(crate) fn from_ad(year: c_int, month: c_int, day: c_int) -> Answer<NepaliDate> {
    let date =
        NepaliDate::from_gregorian(in_range(year)?, small("month", month)?, small("day", day)?)
            .map_err(text)?;
    in_range(date.year)?;
    Ok(date)
}

pub(crate) fn add_days(date: &NepaliDate, days: c_int) -> Answer<NepaliDate> {
    if days > LAST_YEAR * 366 {
        return Err(format!("Out of range: {days} days"));
    }
    let result = date.add_days(days).map_err(text)?;
    in_range(result.year)?;
    Ok(result)
}

pub(crate) fn days_in_month(year: c_int, month: c_int) -> Answer<c_int> {
    // The first day stands for the month: a year that has no dates has no months either.
    bs(year, month, 1)?;
    NepaliDate::days_in_month(year, small("month", month)?)
        .map(c_int::from)
        .map_err(text)
}

pub(crate) fn panchang(date: &NepaliDate) -> Answer<Value> {
    Ok(Value::Map(
        Panchang::of_nepali_date(date).map_err(text)?.fields(),
    ))
}

pub(crate) fn festivals(year: c_int, astronomical: bool) -> Answer<Value> {
    let calendar = if astronomical {
        BsYear::Astronomical
    } else {
        BsYear::Official
    };
    let found = npdatetime::astronomical::festivals(year, calendar).map_err(text)?;
    Ok(Value::List(
        found.iter().map(|x| Value::Map(x.fields())).collect(),
    ))
}

pub(crate) fn set_calendar(json: &str) -> Answer<()> {
    npdatetime::set_calendar(Calendar::from_json(json).map_err(text)?);
    Ok(())
}

/// "2083-09-18". A year before the year 1 has four digits after its minus sign, as in ISO 8601.
pub(crate) fn iso_date(year: i32, month: u8, day: u8) -> String {
    let sign = if year < 0 { "-" } else { "" };
    format!("{sign}{:04}-{month:02}-{day:02}", year.unsigned_abs())
}

/// "2027-01-02T14:40:04+05:45"
pub(crate) fn iso_time(jd: npdatetime::astronomical::core::JulianDay) -> String {
    npt_text(jd).replacen(' ', "T", 1) + "+05:45"
}

fn json(value: &Value, out: &mut String) {
    match value {
        Value::None => out.push_str("null"),
        Value::Flag(x) => out.push_str(&x.to_string()),
        Value::Number(x) => out.push_str(&x.to_string()),
        Value::Text(x) => quoted(x, out),
        Value::Time(x) => quoted(&iso_time(*x), out),
        Value::Date(y, m, d) => quoted(&iso_date(*y, *m, *d), out),
        Value::Map(x) => object(x, out),
        Value::List(x) => {
            out.push('[');
            for (i, item) in x.iter().enumerate() {
                if i > 0 {
                    out.push(',');
                }
                json(item, out);
            }
            out.push(']');
        }
    }
}

fn object(fields: &Fields, out: &mut String) {
    out.push('{');
    for (i, (name, value)) in fields.iter().enumerate() {
        if i > 0 {
            out.push(',');
        }
        quoted(name, out);
        out.push(':');
        json(value, out);
    }
    out.push('}');
}

/// The texts are names from the library, without control characters.
fn quoted(text: &str, out: &mut String) {
    out.push('"');
    out.push_str(&text.replace('\\', "\\\\").replace('"', "\\\""));
    out.push('"');
}

fn to_json(value: &Value) -> String {
    let mut out = String::new();
    json(value, &mut out);
    out
}

fn give(text: String) -> *mut c_char {
    CString::new(text.replace('\0', "")).map_or(null_mut(), CString::into_raw)
}

/// Run `work` and write its result to `out`. A panic must not reach the caller, which may not be Rust.
fn answer<T>(out: *mut T, work: impl FnOnce() -> Answer<T>) -> *mut c_char {
    if out.is_null() {
        return give("The pointer for the result is NULL".into());
    }
    match catch_unwind(AssertUnwindSafe(work)) {
        Ok(Ok(value)) => {
            // SAFETY: not NULL, and the header asks for a pointer to one value of this type.
            unsafe { out.write(value) };
            null_mut()
        }
        Ok(Err(reason)) => give(reason),
        Err(_) => give("Internal error in npdatetime".into()),
    }
}

fn read<'a>(text: *const c_char) -> Answer<&'a str> {
    if text.is_null() {
        return Err("The text is NULL".into());
    }
    // SAFETY: not NULL, and the header asks for text that ends with a zero.
    unsafe { CStr::from_ptr(text) }
        .to_str()
        .map_err(|_| "The text is not UTF-8".into())
}

fn three(date: NepaliDate) -> [c_int; 3] {
    [date.year, date.month.into(), date.day.into()]
}

#[unsafe(no_mangle)]
pub extern "C" fn npdt_version() -> *const c_char {
    concat!(env!("CARGO_PKG_VERSION"), "\0").as_ptr().cast()
}

/// # Safety
/// `text` is NULL or came from this library, and was not freed before.
#[unsafe(no_mangle)]
pub unsafe extern "C" fn npdt_free(text: *mut c_char) {
    if !text.is_null() {
        drop(unsafe { CString::from_raw(text) });
    }
}

#[unsafe(no_mangle)]
pub extern "C" fn npdt_to_ad(
    year: c_int,
    month: c_int,
    day: c_int,
    ad: *mut [c_int; 3],
) -> *mut c_char {
    answer(ad, || {
        let (y, m, d) = bs(year, month, day)?.to_gregorian().map_err(text)?;
        Ok([y, m.into(), d.into()])
    })
}

#[unsafe(no_mangle)]
pub extern "C" fn npdt_from_ad(
    year: c_int,
    month: c_int,
    day: c_int,
    bs: *mut [c_int; 3],
) -> *mut c_char {
    answer(bs, || from_ad(year, month, day).map(three))
}

#[unsafe(no_mangle)]
pub extern "C" fn npdt_today(bs: *mut [c_int; 3]) -> *mut c_char {
    answer(bs, || NepaliDate::today().map(three).map_err(text))
}

#[unsafe(no_mangle)]
pub extern "C" fn npdt_add_days(
    year: c_int,
    month: c_int,
    day: c_int,
    days: c_int,
    result: *mut [c_int; 3],
) -> *mut c_char {
    answer(result, || add_days(&bs(year, month, day)?, days).map(three))
}

#[unsafe(no_mangle)]
pub extern "C" fn npdt_days_in_month(year: c_int, month: c_int, days: *mut c_int) -> *mut c_char {
    answer(days, || days_in_month(year, month))
}

#[unsafe(no_mangle)]
pub extern "C" fn npdt_format(
    year: c_int,
    month: c_int,
    day: c_int,
    pattern: *const c_char,
    result: *mut *mut c_char,
) -> *mut c_char {
    answer(result, || {
        Ok(give(bs(year, month, day)?.format_date(read(pattern)?)))
    })
}

#[unsafe(no_mangle)]
pub extern "C" fn npdt_fiscal_year(
    year: c_int,
    month: c_int,
    day: c_int,
    result: *mut *mut c_char,
) -> *mut c_char {
    answer(result, || Ok(give(bs(year, month, day)?.fiscal_year())))
}

#[unsafe(no_mangle)]
pub extern "C" fn npdt_fiscal_quarter(
    year: c_int,
    month: c_int,
    day: c_int,
    quarter: *mut c_int,
) -> *mut c_char {
    answer(quarter, || {
        Ok(bs(year, month, day)?.fiscal_quarter().into())
    })
}

#[unsafe(no_mangle)]
pub extern "C" fn npdt_panchang(
    year: c_int,
    month: c_int,
    day: c_int,
    result: *mut *mut c_char,
) -> *mut c_char {
    answer(result, || {
        Ok(give(to_json(&panchang(&bs(year, month, day)?)?)))
    })
}

#[unsafe(no_mangle)]
pub extern "C" fn npdt_festivals(
    bs_year: c_int,
    astronomical: c_int,
    result: *mut *mut c_char,
) -> *mut c_char {
    answer(result, || {
        Ok(give(to_json(&festivals(bs_year, astronomical != 0)?)))
    })
}

#[unsafe(no_mangle)]
pub extern "C" fn npdt_set_calendar(json: *const c_char) -> *mut c_char {
    answer(&mut (), || set_calendar(read(json)?))
}

#[unsafe(no_mangle)]
pub extern "C" fn npdt_reset_calendar() {
    npdatetime::reset_calendar();
}

#[unsafe(no_mangle)]
pub extern "C" fn npdt_confirmed_year() -> c_int {
    npdatetime::calendar().confirmed()
}
