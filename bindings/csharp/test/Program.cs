// Run with: make test-csharp
using Npdatetime;

static void Same<T>(T got, T expected)
{
    if (!Equals(got, expected)) throw new Exception($"Expected {expected}, got {got}");
}

static void Refused(Action work)
{
    try
    {
        work();
    }
    catch (ArgumentException)
    {
        return;
    }
    throw new Exception("This was not refused");
}

var date = new NepaliDate(2083, 9, 16);
Same(date.ToDate(), new DateOnly(2026, 12, 31));
Same(NepaliDate.FromDate(new DateOnly(2026, 12, 31)), date);
Same(NepaliDate.Parse("2083-09-16"), date);
Same(date.ToString(), "2083-09-16");
Same(date.Format("%d %B %Y"), "16 Poush 2083");
Same(date.Format("%D %N %K"), "१६ पौष २०८३");
Same(date.FiscalYear, "2083/84");
Same(date.FiscalQuarter, 2);
Same(date.AddDays(15).ToString(), "2083-10-01");
Same(NepaliDate.DaysInMonth(2083, 8), 29);
Same(date.CompareTo(date.AddDays(1)) < 0, true);
Same(NepaliDate.Today().CompareTo(date) > 0, true);
for (var ad = new DateOnly(1918, 4, 13); ad.Year < 2044; ad = ad.AddDays(1)) Same(NepaliDate.FromDate(ad).ToDate(), ad);

Refused(() => new NepaliDate(2083, 13, 1));
Refused(() => new NepaliDate(2083, 257, 1));
Refused(() => NepaliDate.Parse("? 2083-08-30"));
Refused(() => NepaliDate.SetCalendar("{\"2083\": [1]}"));

var day = new NepaliDate(2083, 9, 18).Panchang();
Same(day.GetProperty("ad").GetString(), "2027-01-02");
Same(day.GetProperty("sunrise").GetDateTimeOffset().Offset, new TimeSpan(5, 45, 0));
Same(NepaliDate.Festivals(2083).Single(x => x.Name == "Tihar (Bhai Tika)").Ad, "2026-11-11");
Same(NepaliDate.Festivals(2500, astronomical: true).Count > 20, true);

NepaliDate.SetCalendar("{\"2083\": [31, 31, 32, 31, 31, 31, 30, 29, 29, 30, 30, 30]}");
Same(NepaliDate.DaysInMonth(2083, 9), 29);
NepaliDate.ResetCalendar();
Same(NepaliDate.DaysInMonth(2083, 9), 30);

Same(new NepaliDate(2083, 1, 1).IsConfirmed, true);
Same(new NepaliDate(2100, 1, 1).IsConfirmed, false);
NepaliDate.SetCalendar("{\"confirmed\": 2100}");
Same(new NepaliDate(2100, 1, 1).IsConfirmed, true);
NepaliDate.ResetCalendar();

Console.WriteLine("Npdatetime for .NET works");
