//! A calendar set by the user is used by every conversion.
//! In its own file, so in its own process: the calendar is shared by all threads.
#![cfg(feature = "lookup-tables")]

use npdatetime::{Calendar, NepaliDate, calendar, reset_calendar, set_calendar};

#[test]
fn conversions_follow_the_calendar_that_is_set() {
    let ad = |y, m, d| NepaliDate::new(y, m, d).unwrap().to_gregorian().unwrap();
    let before = ad(2083, 10, 1);
    let magh = |c: &Calendar| c.months(2083).unwrap()[8];

    let mut months = *calendar().months(2083).unwrap();
    months.swap(8, 9);
    let corrected = Calendar::with_years([(2083, months)]).unwrap();
    let moved = i32::from(magh(&corrected)) - i32::from(magh(calendar()));
    assert_ne!(moved, 0);

    set_calendar(corrected);
    assert_eq!(calendar().changes(), [(2083, months)]);
    let after = NepaliDate::new(2083, 10, 1).unwrap();
    assert_eq!(
        after.to_gregorian().unwrap(),
        (before.0, before.1, (i32::from(before.2) + moved) as u8)
    );
    let (y, m, d) = after.to_gregorian().unwrap();
    assert_eq!(NepaliDate::from_gregorian(y, m, d).unwrap(), after);
    assert_eq!(ad(2084, 1, 1), {
        reset_calendar();
        ad(2084, 1, 1)
    });
    assert_eq!(ad(2083, 10, 1), before);
    assert!(calendar().changes().is_empty());
}

/// The picker has its own table and its own last final year, and the documentation names that year too.
/// CI does not run the tests of the picker, so this finds a place that was forgotten in the yearly update.
#[test]
fn the_picker_and_the_documentation_have_the_same_calendar() {
    let root = std::path::Path::new(env!("CARGO_MANIFEST_DIR"));
    let read = |file: &str| std::fs::read_to_string(root.join(file));
    // They are not in the package on crates.io.
    let (Ok(picker), Ok(page)) = (
        read("bindings/javascript/picker.js"),
        read("docs/accuracy.md"),
    ) else {
        return;
    };
    let year = npdatetime::CONFIRMED_YEAR;
    assert!(
        picker.contains(&format!("\nconst CONFIRMED_YEAR = {year};")),
        "CONFIRMED_YEAR in bindings/javascript/picker.js is not {year}, as it is in src/lookup/mod.rs"
    );
    assert!(
        page.contains(&format!("**BS {year}**")),
        "docs/accuracy.md does not say that the calendar is published up to BS {year}"
    );

    let table = picker.split("const BUILT_IN_MONTHS = (").nth(1).unwrap();
    let table = table.split(')').next().unwrap();
    let years: Vec<&str> = table
        .split(|c: char| !c.is_ascii_digit())
        .filter(|group| !group.is_empty())
        .collect();
    let calendar = npdatetime::Calendar::built_in();
    let (first, last) = calendar.years();
    assert_eq!(years.len() as i32, last - first + 1, "years in picker.js");
    for (year, group) in (first..).zip(years) {
        let months: String = calendar
            .months(year)
            .unwrap()
            .iter()
            .map(|days| char::from(b'0' + days % 10))
            .collect();
        assert_eq!(
            group, months,
            "{year} is not the same in BUILT_IN_MONTHS of bindings/javascript/picker.js and in data/calendar_bs.csv"
        );
    }
}
