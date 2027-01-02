# NPDateTime

High-performance Nepali (Bikram Sambat) datetime library for Rust and beyond.

**[Website and documentation](https://4mritgiri.github.io/npdatetime/)** · [Playground](https://4mritgiri.github.io/npdatetime/playground/) · [BS and AD converter](https://4mritgiri.github.io/npdatetime/converter/)

[![Cargo](https://img.shields.io/crates/v/npdatetime.svg)](https://crates.io/crates/npdatetime)
[![Documentation](https://docs.rs/npdatetime/badge.svg)](https://docs.rs/npdatetime)
[![License](https://img.shields.io/crate/l/npdatetime.svg)](LICENSE)

NPDateTime is a modern, fast, and accurate library for working with the Bikram Sambat (BS) calendar. It uniquely combines the speed of lookup tables with the precision of astronomical calculations.

**This version achieves 100% feature parity with the original Python [npdatetime.old](https://github.com/4mritGiri/npdatetime.old) library, while adding an advanced high-precision astronomical engine.**

> **Future BS dates can change.** Nepal finalizes the calendar of each year only shortly before the year begins. Update
> npdatetime every year, or [use your own calendar data](#your-own-calendar-data). For contracts, store the AD date too.
> [More about future years](https://4mritgiri.github.io/npdatetime/accuracy/#future-years)

## 🌟 Key Design Decisions

- **Hybrid Engine**: Use `lookup-tables` for the civil calendar (1975-2100 BS) or `astronomical` for high-precision calculations based on VSOP87 and ELP-2000 theories.
- **Zero Overhead**: Minimal dependencies and `no_std` compatibility for embedded systems.
- **Feature Flags**: Take only what you need. Small binary size by default.
- **Reliability**: Every day from BS 1975 to 2100 is converted to AD and back in the tests, and the panchang is compared with the Swiss Ephemeris.

## 🚀 Quick Start

Add to your `Cargo.toml`:

```toml
[dependencies]
npdatetime = "0.3.0"
```

### Basic Usage

```rust
use npdatetime::prelude::*;

fn main() -> Result<()> {
    // Create a Nepali Date
    let date = NepaliDate::new(2081, 1, 1)?;
    println!("Standard BS: {}", date);

    // Convert to Gregorian
    let (year, month, day) = date.to_gregorian()?;
    println!("AD Date: {}-{:02}-{:02}", year, month, day);

    Ok(())
}
```

### Your Own Calendar Data

```rust
use npdatetime::{Calendar, set_calendar};

// needs the `serde` feature; Calendar::with_years does not
let calendar = Calendar::from_json(r#"{"2083": [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30]}"#)?;
set_calendar(calendar); // every conversion of this process uses it
```

### Astronomical Calculations

Enable the `astronomical` feature to access high-precision tools:

```rust
#[cfg(feature = "astronomical")]
{
    let cal = AstronomicalCalendar::new();
    let info = cal.get_year_info(2081)?;
    println!("Months: {:?}", info.month_lengths);
}
```

## 🛠 Feature Flags

| Feature | Description | Default |
| :--- | :--- | :--- |
| `lookup-tables` | Embedded CSV data (1975-2100 BS) | Yes |
| `astronomical` | High-precision solar/lunar models | No |
| `std` | Standard library features (Chrono) | No |
| `wasm` | JS/WASM interop support | No |
| `python` | PyO3 bindings | No |

## 📊 Performance

NPDateTime achieves exceptional performance through compile-time CSV embedding:

| Operation | Time | Notes |
| :--- | :--- | :--- |
| `days_in_month` | **19-32 ns** | Lookup table access |
| Date creation | **32 ns** | Validates and constructs |
| BS ↔ AD conversion | **35-90 ns** | Full date conversion |
| Format operations | **98-640 ns** | strftime-style formatting |

*Benchmarks on Rust 1.92, release mode*

## 🌍 Multi-Language Support

NPDateTime provides **official bindings** for multiple languages:

### Python (PyO3)
```bash
pip install npdatetime
```

```python
from npdatetime import NepaliDate

date = NepaliDate(2077, 5, 19)
year, month, day = date.to_gregorian()
print(f"{year}-{month:02d}-{day:02d}")  # 2020-09-04
```

### JavaScript/WASM
```bash
npm install @4mritgiri/npdatetime
```

```javascript
import init, { NepaliDate } from '@4mritgiri/npdatetime/pkg/npdatetime_wasm.js';
await init();

const date = new NepaliDate(2077, 5, 19);
const [year, month, day] = date.toGregorian();
console.log(`${year}-${month}-${day}`);  // 2020-9-4
```

The same package has the date picker, with copy-paste code for
[React, Vue, Angular, Svelte, Laravel, Spring, ASP.NET and more](https://4mritgiri.github.io/npdatetime/picker/).

### Java and Kotlin, C#, Go, Dart, C
Built from this repository; they are not on Maven Central, NuGet or pub.dev yet.

```java
NepaliDate date = NepaliDate.of(2077, 5, 19);
date.toLocalDate();  // 2020-09-04
```

See [`bindings/java`](bindings/java/), [`bindings/csharp`](bindings/csharp/), [`bindings/go`](bindings/go/),
[`bindings/dart`](bindings/dart/) and [`bindings/c`](bindings/c/).

See [`bindings/`](bindings/) for detailed setup and API documentation.

## 📚 Documentation

- **[CHANGELOG](CHANGELOG.md)**: Release notes and version history.
- **[CONTRIBUTING](CONTRIBUTING.md)**: How to contribute.
- **[SECURITY](SECURITY.md)**: Security policy and vulnerability reporting.
- **[Roadmap](docs/ROADMAP.md)**: Future plans and progress.
- **[Development Guide](docs/DEVELOPMENT_GUIDE.md)**: Architecture and coding standards.
- **[Astronomy Theory](docs/ASTRONOMY.md)**: The math behind calculations.
- **[Project Structure](docs/PROJECT_STRUCTURE.md)**: Codebase layout.

## 📂 Project Structure

- `src/core/`: Shared types (`NepaliDate`, error handling, formatting).
- `src/lookup/`: Fast table-based calendar logic (1975-2100 BS).
- `src/astronomical/`: High-precision solar (VSOP87) and lunar (ELP-2000) calculations.
- `bindings/python/`: PyO3 bindings for Python.
- `bindings/javascript/`: wasm-bindgen bindings for JavaScript/WASM.
- `bindings/c/`: C functions, for C, C#, Go and Dart, and the native half of Java.
- `bindings/java/`, `bindings/csharp/`, `bindings/go/`, `bindings/dart/`: packages on top of it.
- `examples/`: Usage examples and demonstrations.
- `benches/`: Performance benchmarks.

## 🧪 Testing

```bash
# Run all tests
cargo test

# Run with all features
cargo test --all-features

# Run benchmarks
cargo bench
```

**Test Coverage:** 67 tests, 100% passing

## 📜 License

This project is licensed under the [MIT License](LICENSE).