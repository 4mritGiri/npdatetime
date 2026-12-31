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
