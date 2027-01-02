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
use npdatetime::astronomical::core::JulianDay;

fn main() {
    let noon = JulianDay::from_gregorian(2026, 12, 31, 12.0);
    let tithi = TithiCalculator::get_tithi(noon);
    println!("{} {}", tithi.paksha, tithi.name());
}
```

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
