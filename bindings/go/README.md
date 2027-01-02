# npdatetime for Go

Nepali (Bikram Sambat) dates: BS and AD conversion, formatting, fiscal years, panchang and festivals. Uses cgo.

```go
date, err := npdatetime.New(2083, 9, 16)
ad, err := date.AD() // 2026-12-31
```

Run `bindings/c/build.sh` in the repository once (it needs Rust), and tell Go where the library is:

```bash
export CGO_LDFLAGS="-L/path/to/npdatetime/bindings/c/target/release"
export LD_LIBRARY_PATH="/path/to/npdatetime/bindings/c/target/release"   # DYLD_LIBRARY_PATH on a Mac
go test ./...
```

[Documentation](https://4mritgiri.github.io/npdatetime/languages/#go)
