---
title: Nepali dates in Java and Kotlin
description: Convert Bikram Sambat and AD dates in Java, Kotlin and Spring with npdatetime. Fiscal years, panchang and festivals.
---

# Java and Kotlin

For Java 8 and later. The jar holds the library that is written in Rust, so there is nothing to install next to it.

It is not on Maven Central yet. Build it once from the repository; you need Rust, Maven and a JDK:

```bash
git clone https://github.com/4mritGiri/npdatetime
npdatetime/bindings/c/build.sh                  # the native library for this computer
mvn -f npdatetime/bindings/java install         # into your own ~/.m2
```

```xml
<dependency>
  <groupId>io.github.4mritgiri</groupId>
  <artifactId>npdatetime</artifactId>
  <version>0.3.0</version>
</dependency>
```

In Gradle: `implementation("io.github.4mritgiri:npdatetime:0.3.0")`, with `mavenLocal()` in the repositories.

--8<-- "docs/includes/future.md"

## Convert and format

=== "Java"

    ```java
    import java.time.LocalDate;
    import npdatetime.NepaliDate;

    NepaliDate date = NepaliDate.of(2083, 9, 16);
    date.toLocalDate();                              // 2026-12-31
    NepaliDate.from(LocalDate.of(2026, 12, 31));     // 2083-09-16
    NepaliDate.parse("2083-09-16");                  // what the date picker sends with mode BS
    date.format("%d %B %Y");                         // 16 Poush 2083
    date.format("%D %N %K");                         // १६ पौष २०८३
    date.plusDays(90);                               // 2083-12-17
    date.getFiscalYear();                            // 2083/84
    date.getFiscalQuarter();                         // 2
    ```

=== "Kotlin"

    ```kotlin
    import java.time.LocalDate
    import npdatetime.NepaliDate

    val date = NepaliDate.of(2083, 9, 16)
    date.toLocalDate()                               // 2026-12-31
    NepaliDate.from(LocalDate.of(2026, 12, 31))      // 2083-09-16
    NepaliDate.parse("2083-09-16")                   // what the date picker sends with mode BS
    date.format("%d %B %Y")                          // 16 Poush 2083
    date.plusDays(90)                                // 2083-12-17
    "${date.fiscalYear} Q${date.fiscalQuarter}"      // 2083/84 Q2
    ```

A date that does not exist, or is before BS 1975, is a `java.time.DateTimeException`. `NepaliDate` cannot be changed after
it is made, can be compared and can be a key of a map. `NepaliDate.today()` is today in Nepal.

## Panchang and festivals

```java
Map<String, Object> day = NepaliDate.of(2083, 9, 18).panchang();
OffsetDateTime.parse((String) day.get("sunrise"));   // moments are text in Nepal time

for (Map<String, Object> x : NepaliDate.festivals(2083)) {
    System.out.println(x.get("ad") + " " + x.get("name"));
}
```

The values are `String`, `Long`, `Boolean`, lists and maps, with the names in
[the C header](https://github.com/4mritGiri/npdatetime/blob/master/bindings/c/include/npdatetime.h).

## Spring

A form with the date picker, and the controller that reads it: [Spring with Thymeleaf](picker.md#spring-with-thymeleaf).

## Other computers

`build.sh` adds the library for the computer it runs on. The jar of a
[release](https://github.com/4mritGiri/npdatetime/releases/latest) has Linux, Mac and Windows. To make such a jar yourself, run it there too and
copy the file into `src/main/resources/npdatetime/native/`, in a folder such as `linux-x86_64`, `macos-aarch64` or
`windows-x86_64`. On Android, put the library in `jniLibs`. To use a file from elsewhere, start Java with
`-Dnpdatetime.library=/path/to/file`.

To use your own month lengths, see [accuracy](accuracy.md): `NepaliDate.setCalendar(json)`.
