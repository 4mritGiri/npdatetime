/// Nepali (Bikram Sambat, BS) dates, from BS 1975. Years follow the official calendar to 2100; later ones are
/// calculated from the sun and can be a day off.
///
/// Uses the C library of npdatetime, see README.md for how to add that.
library;

import 'dart:convert';
import 'dart:ffi';
import 'dart:io';

import 'package:ffi/ffi.dart';

/// A holiday or festival. [bs] and [ad] are dates such as "2083-07-25".
typedef Festival = ({String name, String nameNp, bool holiday, String bs, String ad});

/// A BS date. A date that does not exist is an [ArgumentError].
final class NepaliDate implements Comparable<NepaliDate> {
  final int year;

  /// 1 is Baisakh, 12 is Chaitra.
  final int month;
  final int day;

  /// The BS date with these numbers.
  NepaliDate(this.year, this.month, this.day) {
    toDateTime(); // refuses a date that does not exist
  }

  NepaliDate._(List<int> parts)
      : year = parts[0],
        month = parts[1],
        day = parts[2];

  /// Reads a BS date such as "2083-09-16", which is what the date picker submits with mode BS.
  factory NepaliDate.parse(String text) {
    final found = RegExp(r'^(\d{4})-(\d{1,2})-(\d{1,2})$').firstMatch(text);
    if (found == null) throw ArgumentError('"$text" is not a date such as 2083-09-16');
    return NepaliDate(int.parse(found[1]!), int.parse(found[2]!), int.parse(found[3]!));
  }

  /// The BS date of the day that [ad] shows in its own time zone.
  factory NepaliDate.fromDateTime(DateTime ad) =>
      NepaliDate._(_three((out) => _native.fromAd(ad.year, ad.month, ad.day, out)));

  /// Today in Nepal.
  factory NepaliDate.today() => NepaliDate._(_three(_native.today));

  /// The AD date, at midnight UTC, so that the difference of two dates is a whole number of days.
  DateTime toDateTime() {
    final ad = _three((out) => _native.toAd(_int(year), _int(month), _int(day), out));
    return DateTime.utc(ad[0], ad[1], ad[2]);
  }

  /// The date so many days later, or earlier for a negative number.
  NepaliDate addDays(int days) => NepaliDate._(_three((out) => _native.addDays(year, month, day, _int(days), out)));

  /// "%d %B %Y" gives "16 Poush 2083" and "%D %N %K" gives "१६ पौष २०८३".
  String format(String pattern) => using((arena) {
        final text = pattern.toNativeUtf8(allocator: arena);
        return _text((out) => _native.format(year, month, day, text, out));
      });

  /// The fiscal year from Shrawan to Ashadh, such as "2083/84".
  String get fiscalYear => _text((out) => _native.fiscalYear(year, month, day, out));

  /// 1 (Shrawan to Ashwin) to 4 (Baisakh to Ashadh).
  int get fiscalQuarter => _number((out) => _native.fiscalQuarter(year, month, day, out));

  /// The tithi, nakshatra, yoga, karana, sunrise and more of the day in Kathmandu.
  /// Moments are text in Nepal time such as "2027-01-02T14:40:04+05:45", for [DateTime.parse].
  Map<String, dynamic> panchang() =>
      jsonDecode(_text((out) => _native.panchang(year, month, day, out))) as Map<String, dynamic>;

  /// How many days a BS month has, 29 to 32.
  static int daysInMonth(int year, int month) =>
      _number((out) => _native.daysInMonth(_int(year), _int(month), out));

  /// The holidays and festivals of a BS year from 1 to 9999, in the order of their days.
  /// Years outside 1975 to 2100 are always those of the [astronomical] calendar.
  static List<Festival> festivals(int year, {bool astronomical = false}) {
    final json = _text((out) => _native.festivals(_int(year), astronomical ? 1 : 0, out));
    return [
      for (final x in (jsonDecode(json) as List).cast<Map<String, dynamic>>())
        (
          name: x['name'] as String,
          nameNp: x['name_np'] as String,
          holiday: x['holiday'] as bool,
          bs: x['bs'] as String,
          ad: x['ad'] as String,
        ),
    ];
  }

  /// Use corrected month lengths for the whole program, given as JSON:
  /// {"2083": [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30]}.
  /// "confirmed": 2084 beside the years is the last year that is final; it can be the only key.
  static void setCalendar(String json) =>
      using((arena) => _check(_native.setCalendar(json.toNativeUtf8(allocator: arena))));

  /// Go back to the built-in calendar.
  static void resetCalendar() => _native.resetCalendar();

  /// The last BS year whose calendar is final.
  static int get confirmedYear => _native.confirmedYear();

  /// Whether the calendar of this year is final. In a later year the date can still move by a day.
  bool get isConfirmed => year <= confirmedYear;

  @override
  int compareTo(NepaliDate other) => hashCode.compareTo(other.hashCode);

  @override
  bool operator ==(Object other) => other is NepaliDate && hashCode == other.hashCode;

  /// The year, month and day in one number, in the order of the dates.
  @override
  int get hashCode => (year * 16 + month) * 32 + day;

  /// "2083-09-16"
  @override
  String toString() => '$year-${'$month'.padLeft(2, '0')}-${'$day'.padLeft(2, '0')}';
}

/// The path of the C library, when it is not where the system looks for libraries. Set it before the first date.
String? npdatetimeLibrary;

final _native = _Native(DynamicLibrary.open(npdatetimeLibrary ??
    (Platform.isWindows
        ? 'npdatetime_c.dll'
        : Platform.isMacOS
            ? 'libnpdatetime_c.dylib'
            : 'libnpdatetime_c.so')));

/// Keeps a number that does not fit in a C int from becoming another, valid one.
int _int(int x) => x == x.toSigned(32) ? x : -0x80000000;

void _check(Pointer<Utf8> reason) {
  if (reason != nullptr) throw ArgumentError(_take(reason));
}

String _take(Pointer<Utf8> text) {
  try {
    return text.toDartString();
  } finally {
    _native.free(text);
  }
}

List<int> _three(Pointer<Utf8> Function(Pointer<Int>) call) => using((arena) {
      final out = arena<Int>(3);
      _check(call(out));
      return [out[0], out[1], out[2]];
    });

int _number(Pointer<Utf8> Function(Pointer<Int>) call) => using((arena) {
      final out = arena<Int>();
      _check(call(out));
      return out.value;
    });

String _text(Pointer<Utf8> Function(Pointer<Pointer<Utf8>>) call) => using((arena) {
      final out = arena<Pointer<Utf8>>();
      _check(call(out));
      return _take(out.value);
    });

typedef _Date<T extends NativeType> = Pointer<Utf8> Function(Int, Int, Int, Pointer<T>);
typedef _DartDate<T extends NativeType> = Pointer<Utf8> Function(int, int, int, Pointer<T>);

/// bindings/c/include/npdatetime.h
final class _Native {
  final DynamicLibrary library;
  _Native(this.library);

  late final free = library.lookupFunction<Void Function(Pointer<Utf8>), void Function(Pointer<Utf8>)>('npdt_free');
  late final toAd = library.lookupFunction<_Date<Int>, _DartDate<Int>>('npdt_to_ad');
  late final fromAd = library.lookupFunction<_Date<Int>, _DartDate<Int>>('npdt_from_ad');
  late final today =
      library.lookupFunction<Pointer<Utf8> Function(Pointer<Int>), Pointer<Utf8> Function(Pointer<Int>)>('npdt_today');
  late final addDays = library.lookupFunction<Pointer<Utf8> Function(Int, Int, Int, Int, Pointer<Int>),
      Pointer<Utf8> Function(int, int, int, int, Pointer<Int>)>('npdt_add_days');
  late final daysInMonth = library.lookupFunction<Pointer<Utf8> Function(Int, Int, Pointer<Int>),
      Pointer<Utf8> Function(int, int, Pointer<Int>)>('npdt_days_in_month');
  late final format = library.lookupFunction<
      Pointer<Utf8> Function(Int, Int, Int, Pointer<Utf8>, Pointer<Pointer<Utf8>>),
      Pointer<Utf8> Function(int, int, int, Pointer<Utf8>, Pointer<Pointer<Utf8>>)>('npdt_format');
  late final fiscalYear = library.lookupFunction<_Date<Pointer<Utf8>>, _DartDate<Pointer<Utf8>>>('npdt_fiscal_year');
  late final fiscalQuarter = library.lookupFunction<_Date<Int>, _DartDate<Int>>('npdt_fiscal_quarter');
  late final panchang = library.lookupFunction<_Date<Pointer<Utf8>>, _DartDate<Pointer<Utf8>>>('npdt_panchang');
  late final festivals = library.lookupFunction<Pointer<Utf8> Function(Int, Int, Pointer<Pointer<Utf8>>),
      Pointer<Utf8> Function(int, int, Pointer<Pointer<Utf8>>)>('npdt_festivals');
  late final setCalendar =
      library.lookupFunction<Pointer<Utf8> Function(Pointer<Utf8>), Pointer<Utf8> Function(Pointer<Utf8>)>(
          'npdt_set_calendar');
  late final resetCalendar = library.lookupFunction<Void Function(), void Function()>('npdt_reset_calendar');
  late final confirmedYear = library.lookupFunction<Int Function(), int Function()>('npdt_confirmed_year');
}
