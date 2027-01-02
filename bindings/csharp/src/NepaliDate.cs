using System.Runtime.InteropServices;
using System.Text.Json;
using System.Text.Json.Serialization;
using System.Text.RegularExpressions;

namespace Npdatetime;

/// <summary>A holiday or festival. <c>Bs</c> and <c>Ad</c> are dates such as "2083-07-25".</summary>
public sealed record Festival(
    [property: JsonPropertyName("name")] string Name,
    [property: JsonPropertyName("name_np")] string NameNp,
    [property: JsonPropertyName("holiday")] bool Holiday,
    [property: JsonPropertyName("bs")] string Bs,
    [property: JsonPropertyName("ad")] string Ad);

/// <summary>
/// A date of the Nepali calendar (Bikram Sambat, BS), from BS 1975. Years follow the official calendar to 2100;
/// later ones are calculated from the sun and can be a day off.
/// A date that does not exist is an <see cref="ArgumentException"/>.
/// </summary>
public sealed partial record NepaliDate : IComparable<NepaliDate>
{
    /// <summary>The BS year.</summary>
    public int Year { get; }

    /// <summary>1 is Baisakh, 12 is Chaitra.</summary>
    public int Month { get; }

    /// <summary>The day of the month.</summary>
    public int Day { get; }

    /// <summary>The BS date with these numbers.</summary>
    public NepaliDate(int year, int month, int day)
    {
        Check(Native.npdt_to_ad(year, month, day, new int[3])); // refuses a date that does not exist
        (Year, Month, Day) = (year, month, day);
    }

    private NepaliDate(int[] parts) => (Year, Month, Day) = (parts[0], parts[1], parts[2]);

    [GeneratedRegex(@"\A([0-9]{4})-([0-9]{1,2})-([0-9]{1,2})\z")]
    private static partial Regex Iso();

    /// <summary>Reads a BS date such as "2083-09-16", which is what the date picker submits with mode BS.</summary>
    public static NepaliDate Parse(string text)
    {
        var found = Iso().Match(text);
        if (!found.Success) throw new ArgumentException($"\"{text}\" is not a date such as 2083-09-16", nameof(text));
        int Part(int i) => int.Parse(found.Groups[i].ValueSpan);
        return new NepaliDate(Part(1), Part(2), Part(3));
    }

    /// <summary>The BS date of an AD date.</summary>
    public static NepaliDate FromDate(DateOnly ad)
    {
        var bs = new int[3];
        Check(Native.npdt_from_ad(ad.Year, ad.Month, ad.Day, bs));
        return new NepaliDate(bs);
    }

    /// <summary>Today in Nepal.</summary>
    public static NepaliDate Today()
    {
        var bs = new int[3];
        Check(Native.npdt_today(bs));
        return new NepaliDate(bs);
    }

    /// <summary>How many days a BS month has, 29 to 32.</summary>
    public static int DaysInMonth(int year, int month)
    {
        Check(Native.npdt_days_in_month(year, month, out var days));
        return days;
    }

    /// <summary>The AD date.</summary>
    public DateOnly ToDate()
    {
        var ad = new int[3];
        Check(Native.npdt_to_ad(Year, Month, Day, ad));
        return new DateOnly(ad[0], ad[1], ad[2]);
    }

    /// <summary>The date so many days later, or earlier for a negative number.</summary>
    public NepaliDate AddDays(int days)
    {
        var result = new int[3];
        Check(Native.npdt_add_days(Year, Month, Day, days, result));
        return new NepaliDate(result);
    }

    /// <summary>"%d %B %Y" gives "16 Poush 2083" and "%D %N %K" gives "१६ पौष २०८३".</summary>
    public string Format(string pattern)
    {
        Check(Native.npdt_format(Year, Month, Day, pattern, out var result));
        return Take(result);
    }

    /// <summary>The fiscal year from Shrawan to Ashadh, such as "2083/84".</summary>
    public string FiscalYear
    {
        get
        {
            Check(Native.npdt_fiscal_year(Year, Month, Day, out var result));
            return Take(result);
        }
    }

    /// <summary>1 (Shrawan to Ashwin) to 4 (Baisakh to Ashadh).</summary>
    public int FiscalQuarter
    {
        get
        {
            Check(Native.npdt_fiscal_quarter(Year, Month, Day, out var quarter));
            return quarter;
        }
    }

    /// <summary>
    /// The tithi, nakshatra, yoga, karana, sunrise and more of the day in Kathmandu. Moments are text in Nepal time
    /// such as "2027-01-02T14:40:04+05:45", for <see cref="JsonElement.GetDateTimeOffset"/>.
    /// </summary>
    public JsonElement Panchang()
    {
        Check(Native.npdt_panchang(Year, Month, Day, out var json));
        return JsonSerializer.Deserialize<JsonElement>(Take(json));
    }

    /// <summary>
    /// The holidays and festivals of a BS year from 1 to 9999, in the order of their days.
    /// Years outside 1975 to 2100 are always those of the astronomical calendar.
    /// </summary>
    public static IReadOnlyList<Festival> Festivals(int year, bool astronomical = false)
    {
        Check(Native.npdt_festivals(year, astronomical ? 1 : 0, out var json));
        return JsonSerializer.Deserialize<List<Festival>>(Take(json))!;
    }

    /// <summary>
    /// Use corrected month lengths for the whole program, given as JSON:
    /// {"2083": [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30]}.
    /// "confirmed": 2084 beside the years is the last year that is final; it can be the only key.
    /// </summary>
    public static void SetCalendar(string json) => Check(Native.npdt_set_calendar(json));

    /// <summary>Go back to the built-in calendar.</summary>
    public static void ResetCalendar() => Native.npdt_reset_calendar();

    /// <summary>The last BS year whose calendar is final.</summary>
    public static int ConfirmedYear => Native.npdt_confirmed_year();

    /// <summary>Whether the calendar of this year is final. In a later year the date can still move by a day.</summary>
    public bool IsConfirmed => Year <= ConfirmedYear;

    /// <inheritdoc/>
    public int CompareTo(NepaliDate? other) =>
        other is null ? 1 : (Year, Month, Day).CompareTo((other.Year, other.Month, other.Day));

    /// <summary>"2083-09-16".</summary>
    public override string ToString() => $"{Year:D4}-{Month:D2}-{Day:D2}";

    private static void Check(IntPtr reason)
    {
        if (reason != IntPtr.Zero) throw new ArgumentException(Take(reason));
    }

    private static string Take(IntPtr text)
    {
        try
        {
            return Marshal.PtrToStringUTF8(text)!;
        }
        finally
        {
            Native.npdt_free(text);
        }
    }

    /// <summary>bindings/c/include/npdatetime.h</summary>
    private static class Native
    {
        private const string Library = "npdatetime_c";

        [DllImport(Library, CallingConvention = CallingConvention.Cdecl)]
        internal static extern void npdt_free(IntPtr text);

        [DllImport(Library, CallingConvention = CallingConvention.Cdecl)]
        internal static extern IntPtr npdt_to_ad(int year, int month, int day, [Out] int[] ad);

        [DllImport(Library, CallingConvention = CallingConvention.Cdecl)]
        internal static extern IntPtr npdt_from_ad(int year, int month, int day, [Out] int[] bs);

        [DllImport(Library, CallingConvention = CallingConvention.Cdecl)]
        internal static extern IntPtr npdt_today([Out] int[] bs);

        [DllImport(Library, CallingConvention = CallingConvention.Cdecl)]
        internal static extern IntPtr npdt_add_days(int year, int month, int day, int days, [Out] int[] result);

        [DllImport(Library, CallingConvention = CallingConvention.Cdecl)]
        internal static extern IntPtr npdt_days_in_month(int year, int month, out int days);

        [DllImport(Library, CallingConvention = CallingConvention.Cdecl)]
        internal static extern IntPtr npdt_format(
            int year, int month, int day, [MarshalAs(UnmanagedType.LPUTF8Str)] string pattern, out IntPtr result);

        [DllImport(Library, CallingConvention = CallingConvention.Cdecl)]
        internal static extern IntPtr npdt_fiscal_year(int year, int month, int day, out IntPtr result);

        [DllImport(Library, CallingConvention = CallingConvention.Cdecl)]
        internal static extern IntPtr npdt_fiscal_quarter(int year, int month, int day, out int quarter);

        [DllImport(Library, CallingConvention = CallingConvention.Cdecl)]
        internal static extern IntPtr npdt_panchang(int year, int month, int day, out IntPtr json);

        [DllImport(Library, CallingConvention = CallingConvention.Cdecl)]
        internal static extern IntPtr npdt_festivals(int year, int astronomical, out IntPtr json);

        [DllImport(Library, CallingConvention = CallingConvention.Cdecl)]
        internal static extern IntPtr npdt_set_calendar([MarshalAs(UnmanagedType.LPUTF8Str)] string json);

        [DllImport(Library, CallingConvention = CallingConvention.Cdecl)]
        internal static extern void npdt_reset_calendar();

        [DllImport(Library, CallingConvention = CallingConvention.Cdecl)]
        internal static extern int npdt_confirmed_year();
    }
}
