---
title: Nepali dates in Rust
description: The npdatetime crate. Bikram Sambat and AD conversion, formatting, parsing, fiscal years, tithi and sankranti.
---

# Rust

```bash
cargo add npdatetime
```

```rust
use npdatetime::prelude::*;

fn main() -> Result<()> {
    let date = NepaliDate::new(2083, 9, 16)?;
    println!("{:?}", date.to_gregorian()?);                       // (2026, 12, 31)
    println!("{}", NepaliDate::from_gregorian(2026, 12, 31)?);    // 2083-09-16
    println!("{}", NepaliDate::parse("2083-09-16", "%Y-%m-%d")?); // 2083-09-16
    println!("{}", date.format("%d %B %Y"));                      // 16 Poush 2083
    println!("{}", date.add_days(90)?);                           // 2083-12-17
    println!("{} Q{}", date.fiscal_year(), date.fiscal_quarter()); // 2083/84 Q2
    Ok(())
}
```

The full API is on [docs.rs](https://docs.rs/npdatetime).

--8<-- "docs/includes/future.md"

## Format codes

--8<-- "docs/includes/format.md"

`format_date` knows these and more:

| Code | Gives |
|---|---|
| `%y` | 83 |
| `%e` | 5, after a space |
| `%A` | Thursday |
| `%K` `%n` `%D` | २०८३, ०९, ०५ |
| `%N` | पौष |
| `%G` | बिहीवार |

## Features

| Feature | Adds | Default |
|---|---|---|
| `lookup-tables` | The calendar table, BS 1975 to 2100 | Yes |
| `astronomical` | Tithi, sankranti and month lengths calculated from the sun and moon | No |
| `serde` | `Calendar::from_json` | No |

## Tithi

```bash
cargo add npdatetime --features astronomical
```

```rust
use npdatetime::astronomical::TithiCalculator;

fn main() {
    let tithi = TithiCalculator::of_day(2026, 12, 31);
    println!("{} {}", tithi.paksha, tithi.name()); // Krishna Ashtami
}
```

This is the tithi at sunrise in Kathmandu, as in a printed calendar. For another moment, give `get_tithi` a
`JulianDay` in UTC.

## Panchang and festivals

```rust
use npdatetime::NepaliDate;
use npdatetime::astronomical::core::time::npt_text;
use npdatetime::astronomical::{BsYear, Panchang, festivals};

fn main() -> npdatetime::Result<()> {
    let day = Panchang::of_nepali_date(&NepaliDate::new(2083, 9, 18)?)?;
    for part in &day.nakshatra {
        println!("{} until {}", part.name.en, npt_text(part.end)); // Swati until 2027-01-02 19:34:40
    }

    for x in festivals(2083, BsYear::Official)?.iter().filter(|x| x.holiday) {
        println!("{:?} {}", x.ad, x.name.en); // (2026, 4, 14) New Year
    }
    Ok(())
}
```

`Sun::at`, `Moon::at` and `planets` tell where they are in the sky of Kathmandu at a moment, `SunDay::of_day` has the twilight of a
day, and `seasons` the equinoxes and solstices of a year. The [sky](sky.md) page shows them.

`Panchang` has the tithi, nakshatra, yoga, karana, sunrise, moonrise, moon phase, lunar month, Rahu kaal, choghadiya and more for a day from
sunrise to sunrise. `festivals` works for BS 1 to 9999. It calculates them from their tithi, and the government can
announce the neighbouring day. See the [patro](patro.md).

`AstronomicalCalendar` and `BsDate` calculate the months from the sun. About a quarter of their months begin a day
before or after the official calendar, so use `NepaliDate` for dates on documents.

[How the astronomy works](ASTRONOMY.md)

## Your own calendar

```rust
use npdatetime::{Calendar, Result, set_calendar};

fn main() -> Result<()> {
    // needs the serde feature; Calendar::with_years does not
    let calendar = Calendar::from_json(r#"{"2083": [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30]}"#)?;
    set_calendar(calendar);
    Ok(())
}
```
