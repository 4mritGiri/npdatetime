# npdatetime for C

One native library with plain C functions. C#, Go and Dart use it, and it is the native half of the Java package.

```bash
./build.sh    # needs Rust
```

This writes `target/release/libnpdatetime_c.so` (`.dylib` on a Mac, `npdatetime_c.dll` on Windows) and a static library, and
copies the first one to `../java` and `../csharp`. The functions are described in [`include/npdatetime.h`](include/npdatetime.h).
`make test-c` in the main folder builds and runs the test.

[Documentation](https://4mritgiri.github.io/npdatetime/languages/)
