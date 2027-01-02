package npdatetime

import (
	"fmt"
	"testing"
	"time"
)

func must[T any](value T, err error) T {
	if err != nil {
		panic(err)
	}
	return value
}

func Example() {
	date, err := New(2083, 9, 16)
	if err != nil {
		panic(err)
	}
	fmt.Println(date, must(date.AD()).Format(time.DateOnly))
	fmt.Println(must(date.Format("%d %B %Y")), must(date.Format("%D %N %K")))
	fmt.Println(must(date.FiscalYear()), must(date.FiscalQuarter()))
	// Output:
	// 2083-09-16 2026-12-31
	// 16 Poush 2083 १६ पौष २०८३
	// 2083/84 2
}

func TestEveryDay(t *testing.T) {
	for day := time.Date(1918, 4, 13, 0, 0, 0, 0, time.UTC); day.Year() < 2044; day = day.AddDate(0, 0, 1) {
		if back := must(must(FromTime(day)).AD()); !back.Equal(day) {
			t.Fatalf("%s came back as %s", day, back)
		}
	}
}

func TestParseAndCount(t *testing.T) {
	date := must(Parse("2083-09-16"))
	if got := must(date.AddDays(15)).String(); got != "2083-10-01" {
		t.Error(got)
	}
	if got := must(DaysInMonth(2083, 8)); got != 29 {
		t.Error(got)
	}
	must(Today())
}

func TestRefused(t *testing.T) {
	for _, value := range []string{"", "? 2083-08-29", "2083-08-30", "2083-13-01", "2083-09-16 10:30", "1974-01-01"} {
		if date, err := Parse(value); err == nil {
			t.Errorf("%q was read as %s", value, date)
		}
	}
	if _, err := New(2083, 1<<32+1, 1); err == nil {
		t.Error("a month that does not fit was taken for Baisakh")
	}
	if SetCalendar(`{"2083": [1]}`) == nil {
		t.Error("wrong calendar data was taken")
	}
}

func TestPanchangAndFestivals(t *testing.T) {
	day := must(must(New(2083, 9, 18)).Panchang())
	if day["ad"] != "2027-01-02" {
		t.Error(day["ad"])
	}
	must(time.Parse(time.RFC3339, day["sunrise"].(string)))
	for _, x := range must(Festivals(2083, false)) {
		if x.Name == "Tihar (Bhai Tika)" && x.AD == "2026-11-11" && x.BS == "2083-07-25" {
			return
		}
	}
	t.Error("no Bhai Tika")
}

func TestOwnCalendar(t *testing.T) {
	defer ResetCalendar()
	if err := SetCalendar(`{"2083": [31, 31, 32, 31, 31, 31, 30, 29, 29, 30, 30, 30]}`); err != nil {
		t.Fatal(err)
	}
	if got := must(DaysInMonth(2083, 9)); got != 29 {
		t.Error(got)
	}
}

func TestConfirmed(t *testing.T) {
	defer ResetCalendar()
	late := must(New(2100, 1, 1))
	if late.IsConfirmed() || !must(New(2083, 1, 1)).IsConfirmed() {
		t.Error(ConfirmedYear())
	}
	if err := SetCalendar(`{"confirmed": 2100}`); err != nil {
		t.Fatal(err)
	}
	if !late.IsConfirmed() {
		t.Error(ConfirmedYear())
	}
}
