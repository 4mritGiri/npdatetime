use ext_php_rs::convert::IntoZval;
use ext_php_rs::prelude::*;
use ext_php_rs::types::{ZendHashTable, Zval};
use npdatetime::astronomical::core::time::npt_text;
use npdatetime::astronomical::fields::{Fields, Value};
use npdatetime::astronomical::{BsYear, Panchang};
use npdatetime::NepaliDate as CoreNepaliDate;

#[php_class]
#[derive(Debug, Clone)]
pub struct NepaliDate {
    inner: CoreNepaliDate,
}

/// PHP gives whole numbers of any size; 257 must not become 1.
fn small(name: &str, value: i64) -> PhpResult<u8> {
    u8::try_from(value).map_err(|_| PhpException::default(format!("Invalid {name}: {value}")))
}

// The names are those of the documentation, to_gregorian() and so on. Releases up to 0.2.14 had toGregorian()
// and the like by accident, so these work as well.
#[php_impl(rename_methods = "none")]
impl NepaliDate {
    /// Create a new Nepali date
    pub fn __construct(year: i32, month: i64, day: i64) -> PhpResult<Self> {
        CoreNepaliDate::new(year, small("month", month)?, small("day", day)?)
            .map(|inner| Self { inner })
            .map_err(|e| PhpException::default(e.to_string()))
    }

    /// Convert to Gregorian (AD) date
    /// Returns an array [year, month, day]
    pub fn to_gregorian(&self) -> PhpResult<Vec<i64>> {
        self.inner
            .to_gregorian()
            .map(|(y, m, d)| vec![y as i64, m as i64, d as i64])
            .map_err(|e| PhpException::default(e.to_string()))
    }

    /// Create NepaliDate from Gregorian (AD) date
    #[php_static_method]
    pub fn from_gregorian(year: i32, month: i64, day: i64) -> PhpResult<Self> {
        CoreNepaliDate::from_gregorian(year, small("month", month)?, small("day", day)?)
            .map(|inner| Self { inner })
            .map_err(|e| PhpException::default(e.to_string()))
    }

    /// Get today's Nepali date
    #[php_static_method]
    pub fn today() -> PhpResult<Self> {
        CoreNepaliDate::today()
            .map(|inner| Self { inner })
            .map_err(|e| PhpException::default(e.to_string()))
    }

    /// Whether the calendar of this year is final. In a later year the date can still move by a day.
    pub fn is_confirmed(&self) -> bool {
        self.inner.is_confirmed()
    }

    /// Format the date as a string
    pub fn format(&self, format_str: &str) -> String {
        self.inner.format(format_str)
    }

    /// Get the year
    pub fn get_year(&self) -> i32 {
        self.inner.year
    }

    /// Get the month (1-12)
    pub fn get_month(&self) -> i64 {
        self.inner.month as i64
    }

    /// Get the day
    pub fn get_day(&self) -> i64 {
        self.inner.day as i64
    }

    /// The panchang of the day in Kathmandu, from sunrise to the next sunrise
    /// Returns an array. Moments are text in Nepal time, "2027-01-02 14:40:12".
    pub fn panchang(&self) -> PhpResult<Zval> {
        let day = Panchang::of_nepali_date(&self.inner)
            .map_err(|e| PhpException::default(e.to_string()))?;
        array(day.fields())
    }

    /// The holidays and festivals of a BS year, in the order of their days
    /// Returns a list of arrays with the keys name, name_np, holiday, bs and ad
    #[php_static_method]
    pub fn festivals(bs_year: i32, astronomical: Option<bool>) -> PhpResult<Vec<Zval>> {
        let calendar = if astronomical.unwrap_or(false) {
            BsYear::Astronomical
        } else {
            BsYear::Official
        };
        npdatetime::astronomical::festivals(bs_year, calendar)
            .map_err(|e| PhpException::default(e.to_string()))?
            .iter()
            .map(|x| array(x.fields()))
            .collect()
    }

    #[rename("toGregorian")]
    pub fn to_gregorian_camel(&self) -> PhpResult<Vec<i64>> {
        self.to_gregorian()
    }

    #[rename("fromGregorian")]
    #[php_static_method]
    pub fn from_gregorian_camel(year: i32, month: i64, day: i64) -> PhpResult<Self> {
        Self::from_gregorian(year, month, day)
    }

    #[rename("getYear")]
    pub fn get_year_camel(&self) -> i32 {
        self.get_year()
    }

    #[rename("getMonth")]
    pub fn get_month_camel(&self) -> i64 {
        self.get_month()
    }

    #[rename("getDay")]
    pub fn get_day_camel(&self) -> i64 {
        self.get_day()
    }

    /// String representation
    #[rename("__toString")]
    pub fn __to_string(&self) -> String {
        format!("{}", self.inner)
    }
}

fn array(fields: Fields) -> PhpResult<Zval> {
    let mut table = ZendHashTable::new();
    for (name, value) in fields {
        table.insert(name, php_value(value)?)?;
    }
    zval(table)
}

fn php_value(value: Value) -> PhpResult<Zval> {
    match value {
        Value::None => Ok(Zval::new()),
        Value::Flag(x) => zval(x),
        Value::Number(x) => zval(x),
        Value::Text(x) => zval(x),
        Value::Time(x) => zval(npt_text(x)),
        Value::Date(y, m, d) => zval(vec![i64::from(y), i64::from(m), i64::from(d)]),
        Value::Map(x) => array(x),
        Value::List(x) => zval(
            x.into_iter()
                .map(php_value)
                .collect::<PhpResult<Vec<_>>>()?,
        ),
    }
}

fn zval(value: impl IntoZval) -> PhpResult<Zval> {
    Ok(value.into_zval(false)?)
}

#[php_module]
pub fn get_module(module: ModuleBuilder) -> ModuleBuilder {
    module
}
