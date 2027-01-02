// Package npdatetime has the dates of the Nepali calendar (Bikram Sambat, BS), from BS 1975.
// They follow the official calendar to 2100; later years are calculated from the sun and can be a day off.
//
// It uses the C library of npdatetime through cgo, see README.md for how to install that.
package npdatetime

/*
#cgo LDFLAGS: -lnpdatetime_c
#include <stdlib.h>

// As in bindings/c/include/npdatetime.h, so that the header does not have to be installed.
void npdt_free(char *text);
char *npdt_to_ad(int year, int month, int day, int ad[3]);
char *npdt_from_ad(int year, int month, int day, int bs[3]);
char *npdt_today(int bs[3]);
char *npdt_add_days(int year, int month, int day, int days, int result[3]);
char *npdt_days_in_month(int year, int month, int *days);
char *npdt_format(int year, int month, int day, const char *pattern, char **result);
char *npdt_fiscal_year(int year, int month, int day, char **result);
char *npdt_fiscal_quarter(int year, int month, int day, int *quarter);
char *npdt_panchang(int year, int month, int day, char **json);
char *npdt_festivals(int bs_year, int astronomical, char **json);
char *npdt_set_calendar(const char *json);
void npdt_reset_calendar(void);
int npdt_confirmed_year(void);
*/
import "C"

import (
	"encoding/json"
	"errors"
	"fmt"
	"math"
	"time"
	"unsafe"
)

// Date is a BS date. Make one with New, Parse, FromTime or Today, which check it.
type Date struct {
	Year, Month, Day int
}

// Festival is a holiday or festival. BS and AD are dates such as "2083-07-25".
type Festival struct {
	Name    string `json:"name"`
	NameNP  string `json:"name_np"`
	Holiday bool   `json:"holiday"`
	BS      string `json:"bs"`
	AD      string `json:"ad"`
}

func failed(reason *C.char) error {
	if reason == nil {
		return nil
	}
	defer C.npdt_free(reason)
	return errors.New("npdatetime: " + C.GoString(reason))
}

func text(result *C.char, reason *C.char) (string, error) {
	if err := failed(reason); err != nil {
		return "", err
	}
	defer C.npdt_free(result)
	return C.GoString(result), nil
}

// number keeps a value that does not fit in a C int from becoming another, valid one.
func number(x int) C.int {
	if x > math.MaxInt32 || x < math.MinInt32 {
		return math.MinInt32
	}
	return C.int(x)
}

func (d Date) parts() (C.int, C.int, C.int) {
	return number(d.Year), number(d.Month), number(d.Day)
}

func made(parts [3]C.int, reason *C.char) (Date, error) {
	if err := failed(reason); err != nil {
		return Date{}, err
	}
	return Date{int(parts[0]), int(parts[1]), int(parts[2])}, nil
}

// New returns the BS date with these numbers, or an error when it does not exist.
func New(year, month, day int) (Date, error) {
	date := Date{year, month, day}
	_, err := date.AD()
	if err != nil {
		return Date{}, err
	}
	return date, nil
}

// Parse reads a BS date such as "2083-09-16", which is what the date picker submits with mode BS.
func Parse(value string) (Date, error) {
	var year, month, day int
	var rest string
	if n, _ := fmt.Sscanf(value, "%4d-%2d-%2d%s", &year, &month, &day, &rest); n != 3 {
		return Date{}, fmt.Errorf("npdatetime: %q is not a date such as 2083-09-16", value)
	}
	return New(year, month, day)
}

// FromTime returns the BS date of the day that t shows in its own time zone.
func FromTime(t time.Time) (Date, error) {
	year, month, day := t.Date()
	var bs [3]C.int
	reason := C.npdt_from_ad(number(year), C.int(month), C.int(day), &bs[0])
	return made(bs, reason)
}

// Today returns today's date in Nepal.
func Today() (Date, error) {
	var bs [3]C.int
	reason := C.npdt_today(&bs[0])
	return made(bs, reason)
}

// DaysInMonth returns how many days a BS month has, 29 to 32.
func DaysInMonth(year, month int) (int, error) {
	var days C.int
	reason := C.npdt_days_in_month(number(year), number(month), &days)
	return int(days), failed(reason)
}

// AD returns the AD date, at midnight UTC.
func (d Date) AD() (time.Time, error) {
	var ad [3]C.int
	y, m, day := d.parts()
	if err := failed(C.npdt_to_ad(y, m, day, &ad[0])); err != nil {
		return time.Time{}, err
	}
	return time.Date(int(ad[0]), time.Month(ad[1]), int(ad[2]), 0, 0, 0, 0, time.UTC), nil
}

// AddDays returns the date so many days later, or earlier for a negative number.
func (d Date) AddDays(days int) (Date, error) {
	var result [3]C.int
	y, m, day := d.parts()
	reason := C.npdt_add_days(y, m, day, number(days), &result[0])
	return made(result, reason)
}

// Format writes the date: "%d %B %Y" gives "16 Poush 2083" and "%D %N %K" gives "१६ पौष २०८३".
func (d Date) Format(pattern string) (string, error) {
	p := C.CString(pattern)
	defer C.free(unsafe.Pointer(p))
	var result *C.char
	y, m, day := d.parts()
	reason := C.npdt_format(y, m, day, p, &result)
	return text(result, reason)
}

// FiscalYear returns the fiscal year from Shrawan to Ashadh, such as "2083/84".
func (d Date) FiscalYear() (string, error) {
	var result *C.char
	y, m, day := d.parts()
	reason := C.npdt_fiscal_year(y, m, day, &result)
	return text(result, reason)
}

// FiscalQuarter returns 1 (Shrawan to Ashwin) to 4 (Baisakh to Ashadh).
func (d Date) FiscalQuarter() (int, error) {
	var quarter C.int
	y, m, day := d.parts()
	reason := C.npdt_fiscal_quarter(y, m, day, &quarter)
	return int(quarter), failed(reason)
}

// Panchang returns the tithi, nakshatra, yoga, karana, sunrise and more of the day in Kathmandu.
// Moments are text in Nepal time such as "2027-01-02T14:40:04+05:45", which is time.RFC3339.
func (d Date) Panchang() (map[string]any, error) {
	var result *C.char
	y, m, day := d.parts()
	reason := C.npdt_panchang(y, m, day, &result)
	data, err := text(result, reason)
	if err != nil {
		return nil, err
	}
	var panchang map[string]any
	err = json.Unmarshal([]byte(data), &panchang)
	return panchang, err
}

// String returns the date as "2083-09-16".
func (d Date) String() string {
	return fmt.Sprintf("%04d-%02d-%02d", d.Year, d.Month, d.Day)
}

// Festivals returns the holidays and festivals of a BS year from 1 to 9999, in the order of their days.
// Years outside 1975 to 2100 are always those of the astronomical calendar.
func Festivals(year int, astronomical bool) ([]Festival, error) {
	var kind C.int
	if astronomical {
		kind = 1
	}
	var result *C.char
	reason := C.npdt_festivals(number(year), kind, &result)
	data, err := text(result, reason)
	if err != nil {
		return nil, err
	}
	var found []Festival
	err = json.Unmarshal([]byte(data), &found)
	return found, err
}

// SetCalendar uses corrected month lengths for the whole program, given as JSON:
// {"2083": [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30]}.
// "confirmed": 2084 beside the years is the last year that is final; it can be the only key.
func SetCalendar(data string) error {
	p := C.CString(data)
	defer C.free(unsafe.Pointer(p))
	return failed(C.npdt_set_calendar(p))
}

// ResetCalendar goes back to the built-in calendar.
func ResetCalendar() {
	C.npdt_reset_calendar()
}

// ConfirmedYear returns the last BS year whose calendar is final.
func ConfirmedYear() int {
	return int(C.npdt_confirmed_year())
}

// IsConfirmed tells whether the calendar of this year is final. In a later year the date can still move by a day.
func (d Date) IsConfirmed() bool {
	return d.Year <= ConfirmedYear()
}
