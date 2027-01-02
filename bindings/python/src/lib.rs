use std::collections::BTreeMap;

use npdatetime_core::astronomical::core::time::npt_text;
use npdatetime_core::astronomical::fields::{Fields, Value};
use pyo3::exceptions::PyValueError;
use pyo3::prelude::*;
use pyo3::types::PyDict;
use pyo3::IntoPyObjectExt;

/// Nepali (Bikram Sambat) date representation
#[pyclass]
#[derive(Clone)]
struct NepaliDate {
    inner: npdatetime_core::NepaliDate,
}

#[pymethods]
impl NepaliDate {
    /// Create a new Nepali date
    ///
    /// Args:
    ///     year (int): Bikram Sambat year
    ///     month (int): Month (1-12)
    ///     day (int): Day of month
    ///
    /// Returns:
    ///     NepaliDate: A new NepaliDate instance
    ///
    /// Example:
    ///     >>> from npdatetime import NepaliDate
    ///     >>> date = NepaliDate(2077, 5, 19)
    ///     >>> print(date)
    ///     2077-05-19
    #[new]
    fn new(year: i32, month: u8, day: u8) -> PyResult<Self> {
        npdatetime_core::NepaliDate::new(year, month, day)
            .map(|inner| NepaliDate { inner })
            .map_err(|e| PyValueError::new_err(e.to_string()))
    }

    /// Convert to Gregorian (AD) date
    ///
    /// Returns:
    ///     tuple: (year, month, day) as integers
    ///
    /// Example:
    ///     >>> date = NepaliDate(2077, 5, 19)
    ///     >>> date.to_gregorian()
    ///     (2020, 9, 4)
    fn to_gregorian(&self) -> PyResult<(i32, u8, u8)> {
        self.inner
            .to_gregorian()
            .map_err(|e| PyValueError::new_err(e.to_string()))
    }

    /// Create NepaliDate from Gregorian (AD) date
    ///
    /// Args:
    ///     year (int): Gregorian year
    ///     month (int): Month (1-12)
    ///     day (int): Day of month
    ///
    /// Returns:
    ///     NepaliDate: Converted Nepali date
    ///
    /// Example:
    ///     >>> date = NepaliDate.from_gregorian(2020, 9, 4)
    ///     >>> print(date)
    ///     2077-05-19
    #[staticmethod]
    fn from_gregorian(year: i32, month: u8, day: u8) -> PyResult<Self> {
        npdatetime_core::NepaliDate::from_gregorian(year, month, day)
            .map(|inner| NepaliDate { inner })
            .map_err(|e| PyValueError::new_err(e.to_string()))
    }

    /// Get today's Nepali date
    ///
    /// Returns:
    ///     NepaliDate: Today's date in BS
    #[staticmethod]
    fn today() -> PyResult<Self> {
        npdatetime_core::NepaliDate::today()
            .map(|inner| NepaliDate { inner })
            .map_err(|e| PyValueError::new_err(e.to_string()))
    }

    /// Format the date as a string
    ///
    /// Args:
    ///     format_str (str): Format string (strftime-style)
    ///
    /// Returns:
    ///     str: Formatted date string
    ///
    /// Example:
    ///     >>> date = NepaliDate(2077, 5, 19)
    ///     >>> date.format("%d %B %Y")
    ///     '19 Bhadra 2077'
    fn format(&self, format_str: &str) -> String {
        self.inner.format(format_str)
    }

    /// Add days to the date
    ///
    /// Args:
    ///     days (int): Number of days to add (can be negative)
    ///
    /// Returns:
    ///     NepaliDate: New date after adding days
    fn add_days(&self, days: i32) -> PyResult<Self> {
        self.inner
            .add_days(days)
            .map(|inner| NepaliDate { inner })
            .map_err(|e| PyValueError::new_err(e.to_string()))
    }

    /// Get the ordinal representation of the date (days since 1975-01-01 BS)
    fn to_ordinal(&self) -> i32 {
        self.inner.to_ordinal()
    }

    /// Create NepaliDate from an ordinal
    #[staticmethod]
    fn from_ordinal(ordinal: i32) -> PyResult<Self> {
        npdatetime_core::NepaliDate::from_ordinal(ordinal)
            .map(|inner| NepaliDate { inner })
            .map_err(|e| PyValueError::new_err(e.to_string()))
    }

    /// Get the Nepali Fiscal Year (e.g., "2080/81")
    #[getter]
    fn fiscal_year(&self) -> String {
        self.inner.fiscal_year()
    }

    /// Get the fiscal quarter (1-4)
    #[getter]
    fn fiscal_quarter(&self) -> u8 {
        self.inner.fiscal_quarter()
    }

    /// Whether the calendar of this year is final. In a later year the date can still move by a day.
    #[getter]
    fn is_confirmed(&self) -> bool {
        self.inner.is_confirmed()
    }

    /// Format the date in Unicode Devanagari script
    fn format_unicode(&self) -> String {
        self.inner.format_unicode()
    }

    /// Generate a visual month calendar
    fn month_calendar(&self) -> String {
        self.inner.month_calendar()
    }

    /// Get the year
    #[getter]
    fn year(&self) -> i32 {
        self.inner.year
    }

    /// Get the month (1-12)
    #[getter]
    fn month(&self) -> u8 {
        self.inner.month
    }

    /// Get the day
    #[getter]
    fn day(&self) -> u8 {
        self.inner.day
    }

    /// String representation
    fn __str__(&self) -> String {
        format!("{}", self.inner)
    }

    /// Debug representation
    fn __repr__(&self) -> String {
        format!(
            "NepaliDate({}, {}, {})",
            self.inner.year, self.inner.month, self.inner.day
        )
    }

    /// Equality comparison
    fn __eq__(&self, other: &Self) -> bool {
        self.inner == other.inner
    }

    /// Less than comparison
    fn __lt__(&self, other: &Self) -> bool {
        self.inner < other.inner
    }

    ///  Less than or equal comparison
    fn __le__(&self, other: &Self) -> bool {
        self.inner <= other.inner
    }

    /// Greater than comparison
    fn __gt__(&self, other: &Self) -> bool {
        self.inner > other.inner
    }

    /// Greater than or equal comparison
    fn __ge__(&self, other: &Self) -> bool {
        self.inner >= other.inner
    }

    /// Get the tithi of the day: the one at sunrise in Kathmandu, as in a printed calendar
    ///
    /// Returns:
    ///     str: Tithi name (e.g., "Shukla Pratipada", "Krishna Dwitiya", "Purnima", "Amavasya")
    fn tithi(&self) -> PyResult<String> {
        let (y, m, d) = self
            .inner
            .to_gregorian()
            .map_err(|e| PyValueError::new_err(e.to_string()))?;

        use npdatetime_core::astronomical::TithiCalculator;

        let tithi = TithiCalculator::of_day(y, m as u8, d as u8);

        Ok(format!("{} {}", tithi.paksha, tithi.name()))
    }

    /// Get the tithi at sunrise in Kathmandu with its paksha and index, start and end times in Nepal Standard Time (NPT)
    ///
    /// Returns:
    ///     dict: { "name": str, "paksha": str, "index": int, "start_time": str, "end_time": str }
    fn tithi_details<'py>(&self, py: Python<'py>) -> PyResult<Bound<'py, PyDict>> {
        let (y, m, d) = self
            .inner
            .to_gregorian()
            .map_err(|e| PyValueError::new_err(e.to_string()))?;

        use npdatetime_core::astronomical::solar::sunrise::kathmandu_sunrise;
        use npdatetime_core::astronomical::TithiCalculator;

        let sunrise = kathmandu_sunrise(y, m as u8, d as u8);
        let tithi = TithiCalculator::get_tithi(sunrise);

        let start_jd = TithiCalculator::find_tithi_end(tithi.index - 1, sunrise).unwrap_or(sunrise);
        let end_jd = TithiCalculator::find_tithi_end(tithi.index, sunrise).unwrap_or(sunrise);

        let dict = PyDict::new(py);
        dict.set_item("name", format!("{} {}", tithi.paksha, tithi.name()))?;
        dict.set_item("paksha", format!("{}", tithi.paksha))?;
        dict.set_item("index", tithi.index)?;
        dict.set_item("start_time", npt_text(start_jd))?;
        dict.set_item("end_time", npt_text(end_jd))?;

        Ok(dict)
    }

    /// The panchang of the day in Kathmandu, from sunrise to the next sunrise
    ///
    /// Returns:
    ///     dict: "tithi", "nakshatra", "yoga", "karana" and "moon_rashi" are lists of
    ///         {"index", "name", "name_np", "start", "end"}; the first one is there at sunrise.
    ///         Moments are text in Nepal time ("2027-01-02 14:40:12"), "moonrise" and
    ///         "moonset" can be None.
    fn panchang<'py>(&self, py: Python<'py>) -> PyResult<Bound<'py, PyDict>> {
        let (y, m, d) = self
            .inner
            .to_gregorian()
            .map_err(|e| PyValueError::new_err(e.to_string()))?;
        let day = npdatetime_core::astronomical::Panchang::of_day(y, m as u8, d as u8)
            .map_err(|e| PyValueError::new_err(e.to_string()))?;
        dict(py, day.fields())
    }
}

/// Astronomical Bikram Sambat date representation
#[pyclass]
#[derive(Clone)]
struct BsDate {
    inner: npdatetime_core::astronomical::BsDate,
}

#[pymethods]
impl BsDate {
    /// Create a new astronomical BS date
    #[new]
    fn new(year: i32, month: u8, day: u8) -> PyResult<Self> {
        npdatetime_core::astronomical::BsDate::new(year, month, day)
            .map(|inner| BsDate { inner })
            .map_err(|e| PyValueError::new_err(e.to_string()))
    }

    /// Create BsDate from Gregorian (AD) date
    #[staticmethod]
    fn from_gregorian(year: i32, month: u8, day: u8) -> PyResult<Self> {
        npdatetime_core::astronomical::BsDate::from_gregorian(year, month, day)
            .map(|inner| BsDate { inner })
            .map_err(|e| PyValueError::new_err(e.to_string()))
    }

    /// Convert to Gregorian (AD) date
    fn to_gregorian(&self) -> PyResult<(i32, u8, u8)> {
        self.inner
            .to_gregorian()
            .map(|(y, m, d)| (y, m as u8, d as u8))
            .map_err(|e| PyValueError::new_err(e.to_string()))
    }

    /// Get the year
    #[getter]
    fn year(&self) -> i32 {
        self.inner.year
    }

    /// Get the month
    #[getter]
    fn month(&self) -> u8 {
        self.inner.month
    }

    /// Get the day
    #[getter]
    fn day(&self) -> u8 {
        self.inner.day
    }

    /// Get the tithi of the day: the one at sunrise in Kathmandu, as in a printed calendar
    fn tithi(&self) -> PyResult<String> {
        let (y, m, d) = self
            .inner
            .to_gregorian()
            .map_err(|e| PyValueError::new_err(e.to_string()))?;

        use npdatetime_core::astronomical::TithiCalculator;

        let tithi = TithiCalculator::of_day(y, m as u8, d as u8);

        Ok(format!("{} {}", tithi.paksha, tithi.name()))
    }

    /// Get the tithi at sunrise in Kathmandu with its paksha and index, start and end times in Nepal Standard Time (NPT)
    fn tithi_details<'py>(&self, py: Python<'py>) -> PyResult<Bound<'py, PyDict>> {
        let (y, m, d) = self
            .inner
            .to_gregorian()
            .map_err(|e| PyValueError::new_err(e.to_string()))?;

        use npdatetime_core::astronomical::solar::sunrise::kathmandu_sunrise;
        use npdatetime_core::astronomical::TithiCalculator;

        let sunrise = kathmandu_sunrise(y, m as u8, d as u8);
        let tithi = TithiCalculator::get_tithi(sunrise);

        let start_jd = TithiCalculator::find_tithi_end(tithi.index - 1, sunrise).unwrap_or(sunrise);
        let end_jd = TithiCalculator::find_tithi_end(tithi.index, sunrise).unwrap_or(sunrise);

        let dict = PyDict::new(py);
        dict.set_item("name", format!("{} {}", tithi.paksha, tithi.name()))?;
        dict.set_item("paksha", format!("{}", tithi.paksha))?;
        dict.set_item("index", tithi.index)?;
        dict.set_item("start_time", npt_text(start_jd))?;
        dict.set_item("end_time", npt_text(end_jd))?;

        Ok(dict)
    }

    /// The panchang of the day in Kathmandu, from sunrise to the next sunrise
    ///
    /// Returns:
    ///     dict: "tithi", "nakshatra", "yoga", "karana" and "moon_rashi" are lists of
    ///         {"index", "name", "name_np", "start", "end"}; the first one is there at sunrise.
    ///         Moments are text in Nepal time ("2027-01-02 14:40:12"), "moonrise" and
    ///         "moonset" can be None.
    fn panchang<'py>(&self, py: Python<'py>) -> PyResult<Bound<'py, PyDict>> {
        let (y, m, d) = self
            .inner
            .to_gregorian()
            .map_err(|e| PyValueError::new_err(e.to_string()))?;
        let day = npdatetime_core::astronomical::Panchang::of_day(y, m as u8, d as u8)
            .map_err(|e| PyValueError::new_err(e.to_string()))?;
        dict(py, day.fields())
    }

    fn __str__(&self) -> String {
        format!("{}", self.inner)
    }

    fn __repr__(&self) -> String {
        format!(
            "BsDate({}, {}, {})",
            self.inner.year, self.inner.month, self.inner.day
        )
    }
}

/// The holidays and festivals of a BS year, in the order of their days
///
/// Args:
///     bs_year (int): 1 to 9999
///     astronomical (bool): Take the year of the astronomical calendar. Years outside
///         1975-2100 always are.
///
/// Returns:
///     list[dict]: [{"name": str, "name_np": str, "holiday": bool, "bs": (year, month, day), "ad": (year, month, day)}]
///
/// Example:
///     >>> from npdatetime import festivals
///     >>> [x["ad"] for x in festivals(2083) if x["name"] == "Tihar (Bhai Tika)"]
///     [(2026, 11, 11)]
#[pyfunction]
#[pyo3(signature = (bs_year, astronomical = false))]
fn festivals(py: Python<'_>, bs_year: i32, astronomical: bool) -> PyResult<Vec<Bound<'_, PyDict>>> {
    use npdatetime_core::astronomical::BsYear;
    let calendar = if astronomical {
        BsYear::Astronomical
    } else {
        BsYear::Official
    };
    npdatetime_core::astronomical::festivals(bs_year, calendar)
        .map_err(|e| PyValueError::new_err(e.to_string()))?
        .iter()
        .map(|x| dict(py, x.fields()))
        .collect()
}

fn dict(py: Python<'_>, fields: Fields) -> PyResult<Bound<'_, PyDict>> {
    let dict = PyDict::new(py);
    for (name, value) in fields {
        dict.set_item(name, python_value(py, value)?)?;
    }
    Ok(dict)
}

fn python_value(py: Python<'_>, value: Value) -> PyResult<Py<PyAny>> {
    match value {
        Value::None => Ok(py.None()),
        Value::Flag(x) => x.into_py_any(py),
        Value::Number(x) => x.into_py_any(py),
        Value::Text(x) => x.into_py_any(py),
        Value::Time(x) => npt_text(x).into_py_any(py),
        Value::Date(y, m, d) => (y, m, d).into_py_any(py),
        Value::Map(x) => dict(py, x)?.into_py_any(py),
        Value::List(x) => {
            let items = x
                .into_iter()
                .map(|x| python_value(py, x))
                .collect::<PyResult<Vec<_>>>()?;
            items.into_py_any(py)
        }
    }
}

// u16: Python would get a Vec<u8> as bytes, not as a list
type Changes = BTreeMap<i32, Vec<u16>>;

fn changes(calendar: &npdatetime_core::Calendar) -> Changes {
    calendar
        .changes()
        .into_iter()
        .map(|(year, months)| (year, months.map(u16::from).to_vec()))
        .collect()
}

fn read_calendar(data: &Bound<'_, PyAny>) -> PyResult<npdatetime_core::Calendar> {
    let json: String = match data.extract() {
        Ok(text) => text,
        Err(_) => data
            .py()
            .import("json")?
            .call_method1("dumps", (data,))?
            .extract()?,
    };
    npdatetime_core::Calendar::from_json(&json).map_err(|e| PyValueError::new_err(e.to_string()))
}

/// Use corrected BS years for every conversion of this process.
///
/// Args:
///     data (str | dict | list): Month lengths, as JSON text or as Python data:
///         {2083: [31, 31, ...]}, [{"year": 2083, "months": [31, 31, ...]}], or
///         either of them under the key "years". Years that are left out stay as
///         they are in the built-in calendar. "confirmed": 2084 is the last year
///         that is final, for a calendar published after this version.
///
/// Returns:
///     dict: The years that now differ from the built-in calendar
///
/// Raises:
///     ValueError: The data cannot be right. The calendar stays as it was.
#[pyfunction]
fn set_calendar(data: &Bound<'_, PyAny>) -> PyResult<Changes> {
    let calendar = read_calendar(data)?;
    let result = changes(&calendar);
    npdatetime_core::set_calendar(calendar);
    Ok(result)
}

/// Check calendar data as set_calendar does, without using it.
#[pyfunction]
fn check_calendar(data: &Bound<'_, PyAny>) -> PyResult<Changes> {
    Ok(changes(&read_calendar(data)?))
}

/// Go back to the built-in calendar.
#[pyfunction]
fn reset_calendar() {
    npdatetime_core::reset_calendar();
}

/// The years that differ from the built-in calendar, with their month lengths.
#[pyfunction]
fn calendar_changes() -> Changes {
    changes(npdatetime_core::calendar())
}

/// The last BS year whose calendar is final: CONFIRMED_YEAR, or "confirmed" of set_calendar().
#[pyfunction]
fn confirmed_year() -> i32 {
    npdatetime_core::calendar().confirmed()
}

/// NPDateTime - Fast Nepali (Bikram Sambat) datetime library
#[pymodule]
fn npdatetime(m: &Bound<'_, PyModule>) -> PyResult<()> {
    m.add_class::<NepaliDate>()?;
    m.add_class::<BsDate>()?;
    m.add_function(wrap_pyfunction!(festivals, m)?)?;
    m.add_function(wrap_pyfunction!(set_calendar, m)?)?;
    m.add_function(wrap_pyfunction!(check_calendar, m)?)?;
    m.add_function(wrap_pyfunction!(reset_calendar, m)?)?;
    m.add_function(wrap_pyfunction!(calendar_changes, m)?)?;
    m.add_function(wrap_pyfunction!(confirmed_year, m)?)?;
    m.add("CONFIRMED_YEAR", npdatetime_core::CONFIRMED_YEAR)?;
    m.add("__version__", env!("CARGO_PKG_VERSION"))?;
    m.add(
        "__all__",
        vec![
            "NepaliDate",
            "BsDate",
            "festivals",
            "set_calendar",
            "check_calendar",
            "reset_calendar",
            "calendar_changes",
            "confirmed_year",
            "CONFIRMED_YEAR",
            "__version__",
        ],
    )?;
    Ok(())
}
