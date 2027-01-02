# npdatetime for C

One native library with plain C functions. C#, Go and Dart use it, and it is the native half of the Java package.

```bash
./build.sh    # needs Rust
```

This writes `target/release/libnpdatetime_c.so` (`.dylib` on a Mac, `npdatetime_c.dll` on Windows) and a static library, and
copies the first one to `../java` and `../csharp`. The functions are described in [`include/npdatetime.h`](include/npdatetime.h).
`make test-c` in the main folder builds and runs the test.

> **Future BS dates can change.** Nepal finalizes the calendar of each year only shortly before the year begins. Update
> npdatetime every year, or load your own calendar data with `npdt_set_calendar(json)`. For contracts, store the AD date too.
> [More about future years](https://4mritgiri.github.io/npdatetime/accuracy/#future-years)

[Documentation](https://4mritgiri.github.io/npdatetime/languages/)
