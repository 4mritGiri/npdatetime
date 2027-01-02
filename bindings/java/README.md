# npdatetime for Java and Kotlin

Nepali (Bikram Sambat) dates: BS and AD conversion, formatting, fiscal years, panchang and festivals. Java 8 or later.

```java
NepaliDate date = NepaliDate.of(2083, 9, 16);
date.toLocalDate();                              // 2026-12-31
NepaliDate.from(LocalDate.of(2026, 12, 31));     // 2083-09-16
```

Build it with Rust, Maven and a JDK:

```bash
../c/build.sh    # the native library for this computer, into src/main/resources
mvn install
```

> **Future BS dates can change.** Nepal finalizes the calendar of each year only shortly before the year begins. Update
> npdatetime every year, or load your own calendar data with `NepaliDate.setCalendar(json)`. For contracts, store the AD date too.
> [More about future years](https://4mritgiri.github.io/npdatetime/accuracy/#future-years)

[Documentation](https://4mritgiri.github.io/npdatetime/java/)
