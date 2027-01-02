---
title: Nepali dates in C#, Go, Dart and C
description: Convert Bikram Sambat and AD dates in .NET, Go, Dart, C and C++ with npdatetime.
---

# C#, Go, Dart and C

These use one C library, `npdatetime_c`. They are not on NuGet or pub.dev yet. Build the library once from the repository,
with Rust:

```bash
git clone https://github.com/4mritGiri/npdatetime
npdatetime/bindings/c/build.sh
```

It is then in `npdatetime/bindings/c/target/release`. Every language refuses a date that does not exist or is before BS 1975.
Moments are text in Nepal time, such as `2027-01-02T14:40:04+05:45`.

--8<-- "docs/includes/future.md"

## C#

For .NET 8 and later. `build.sh` puts the library where the project finds it.

```bash
dotnet add reference npdatetime/bindings/csharp/src/Npdatetime.csproj
```

```csharp
using Npdatetime;

var date = new NepaliDate(2083, 9, 16);
date.ToDate();                                         // 2026-12-31, a DateOnly
NepaliDate.FromDate(new DateOnly(2026, 12, 31));       // 2083-09-16
NepaliDate.Parse("2083-09-16");                        // what the date picker sends with mode BS
date.Format("%d %B %Y");                               // 16 Poush 2083
date.AddDays(90);                                      // 2083-12-17
date.FiscalYear;                                       // 2083/84

new NepaliDate(2083, 9, 18).Panchang().GetProperty("sunrise").GetDateTimeOffset();
NepaliDate.Festivals(2083).Where(x => x.Holiday);
```

A wrong date is an `ArgumentException`. For a form with the picker, see [ASP.NET](picker.md#aspnet-with-razor-pages).

## Go

Uses cgo, so a C compiler is needed.

```bash
go mod edit -replace github.com/4mritGiri/npdatetime/bindings/go=./npdatetime/bindings/go
go get github.com/4mritGiri/npdatetime/bindings/go
export CGO_LDFLAGS="-L$PWD/npdatetime/bindings/c/target/release"
export LD_LIBRARY_PATH="$PWD/npdatetime/bindings/c/target/release"   # DYLD_LIBRARY_PATH on a Mac
```

```go
date, err := npdatetime.New(2083, 9, 16)            // or Parse("2083-09-16")
ad, err := date.AD()                                // 2026-12-31, a time.Time
bs, err := npdatetime.FromTime(ad)                  // 2083-09-16
text, err := date.Format("%d %B %Y")                // 16 Poush 2083
year, err := date.FiscalYear()                      // 2083/84
festivals, err := npdatetime.Festivals(2083, false) // and date.Panchang()
```

## Dart

For Dart on a server or desktop. An app for a phone needs the library built for that phone, which `build.sh` does not do.

```bash
dart pub add npdatetime --path npdatetime/bindings/dart
```

```dart
import 'package:npdatetime/npdatetime.dart';

void main() {
  // only when the library is not where the system looks for libraries
  npdatetimeLibrary = 'npdatetime/bindings/c/target/release/libnpdatetime_c.so';

  final date = NepaliDate(2083, 9, 16);
  print(date.toDateTime());                                  // 2026-12-31 00:00:00.000Z
  print(NepaliDate.fromDateTime(DateTime(2026, 12, 31)));    // 2083-09-16
  print(date.format('%d %B %Y'));                            // 16 Poush 2083
  print('${date.fiscalYear} Q${date.fiscalQuarter}');        // 2083/84 Q2
  print(NepaliDate.festivals(2083).first.name);
}
```

## C and C++

```c
#include <stdio.h>
#include "npdatetime.h"

int main(void) {
    int ad[3];
    char *error = npdt_to_ad(2083, 9, 16, ad);   /* NULL when it worked */
    if (error) {
        fprintf(stderr, "%s\n", error);
        npdt_free(error);
        return 1;
    }
    printf("%d-%02d-%02d\n", ad[0], ad[1], ad[2]); /* 2026-12-31 */
    return 0;
}
```

```bash
cc -Inpdatetime/bindings/c/include app.c -Lnpdatetime/bindings/c/target/release -lnpdatetime_c -o app
```

All functions are described in
[npdatetime.h](https://github.com/4mritGiri/npdatetime/blob/master/bindings/c/include/npdatetime.h). Other languages that can
call C, such as Ruby or Swift, can use it in the same way.
