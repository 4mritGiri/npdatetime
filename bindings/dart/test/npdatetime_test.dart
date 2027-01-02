import 'dart:io';

import 'package:npdatetime/npdatetime.dart';
import 'package:test/test.dart';

void main() {
  npdatetimeLibrary = Platform.environment['NPDATETIME_LIBRARY'];
  final date = NepaliDate(2083, 9, 16);

  test('converts both ways', () {
    expect(date.toDateTime(), DateTime.utc(2026, 12, 31));
    expect(NepaliDate.fromDateTime(DateTime(2026, 12, 31)), date);
    expect(NepaliDate.parse('2083-09-16'), date);
    for (var ad = DateTime.utc(1918, 4, 13); ad.year < 2044; ad = ad.add(const Duration(days: 1))) {
      expect(NepaliDate.fromDateTime(ad).toDateTime(), ad);
    }
  });

  test('writes dates', () {
    expect('$date', '2083-09-16');
    expect(date.format('%d %B %Y'), '16 Poush 2083');
    expect(date.format('%D %N %K'), '१६ पौष २०८३');
    expect(date.fiscalYear, '2083/84');
    expect(date.fiscalQuarter, 2);
  });

  test('counts', () {
    expect('${date.addDays(15)}', '2083-10-01');
    expect(NepaliDate.daysInMonth(2083, 8), 29);
    expect(date.compareTo(date.addDays(1)), lessThan(0));
    expect(NepaliDate.today().compareTo(date), greaterThan(0));
  });

  test('refuses what does not exist', () {
    expect(() => NepaliDate(2083, 13, 1), throwsArgumentError);
    expect(() => NepaliDate(2083, 257, 1), throwsArgumentError);
    expect(() => NepaliDate(2083, 0x100000001, 1), throwsArgumentError);
    expect(() => NepaliDate.parse('? 2083-08-30'), throwsArgumentError);
    expect(() => NepaliDate.setCalendar('{"2083": [1]}'), throwsArgumentError);
  });

  test('panchang and festivals', () {
    final day = NepaliDate(2083, 9, 18).panchang();
    expect(day['ad'], '2027-01-02');
    expect(DateTime.parse(day['sunrise'] as String).isUtc, isTrue);
    expect(NepaliDate.festivals(2083).singleWhere((x) => x.name == 'Tihar (Bhai Tika)').ad, '2026-11-11');
    expect(NepaliDate.festivals(2500, astronomical: true).length, greaterThan(20));
  });

  test('own calendar', () {
    NepaliDate.setCalendar('{"2083": [31, 31, 32, 31, 31, 31, 30, 29, 29, 30, 30, 30]}');
    addTearDown(NepaliDate.resetCalendar);
    expect(NepaliDate.daysInMonth(2083, 9), 29);
  });

  test('final years', () {
    addTearDown(NepaliDate.resetCalendar);
    expect(NepaliDate(2083, 1, 1).isConfirmed, isTrue);
    expect(NepaliDate(2100, 1, 1).isConfirmed, isFalse);
    NepaliDate.setCalendar('{"confirmed": 2100}');
    expect(NepaliDate(2100, 1, 1).isConfirmed, isTrue);
  });
}
