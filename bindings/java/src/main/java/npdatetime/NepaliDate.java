package npdatetime;

import java.io.Serializable;
import java.time.DateTimeException;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * A date of the Nepali calendar (Bikram Sambat, BS), from BS 1975. It cannot be changed. Years follow the official
 * calendar to 2100; later ones are calculated from the sun and can be a day off.
 *
 * <pre>{@code
 * NepaliDate date = NepaliDate.of(2083, 9, 16);
 * date.toLocalDate();                             // 2026-12-31
 * NepaliDate.from(LocalDate.of(2026, 12, 31));    // 2083-09-16
 * }</pre>
 *
 * A date that does not exist is a {@link DateTimeException}.
 */
public final class NepaliDate implements Comparable<NepaliDate>, Serializable {
    private static final long serialVersionUID = 1;
    private static final Pattern ISO = Pattern.compile("(\\d{4})-(\\d{1,2})-(\\d{1,2})");

    private final int year;
    private final int month;
    private final int day;

    private NepaliDate(int... parts) {
        year = parts[0];
        month = parts[1];
        day = parts[2];
    }

    /** The BS date with these numbers; months are 1 to 12. */
    public static NepaliDate of(int year, int month, int day) {
        Native.toAd(year, month, day); // refuses a date that does not exist
        return new NepaliDate(year, month, day);
    }

    /** The BS date in text such as "2083-09-16", which is what the date picker submits with mode BS. */
    public static NepaliDate parse(CharSequence text) {
        Matcher found = ISO.matcher(text);
        if (!found.matches()) {
            throw new DateTimeException("\"" + text + "\" is not a date such as 2083-09-16");
        }
        return of(
                Integer.parseInt(found.group(1)),
                Integer.parseInt(found.group(2)),
                Integer.parseInt(found.group(3)));
    }

    /** The BS date of an AD date. */
    public static NepaliDate from(LocalDate ad) {
        return new NepaliDate(Native.fromAd(ad.getYear(), ad.getMonthValue(), ad.getDayOfMonth()));
    }

    /** Today in Nepal. */
    public static NepaliDate today() {
        return new NepaliDate(Native.today());
    }

    /** How many days a BS month has, 29 to 32. */
    public static int daysInMonth(int year, int month) {
        return Native.daysInMonth(year, month);
    }

    public int getYear() {
        return year;
    }

    /** 1 is Baisakh, 12 is Chaitra. */
    public int getMonth() {
        return month;
    }

    public int getDay() {
        return day;
    }

    /** The AD date. */
    public LocalDate toLocalDate() {
        int[] ad = Native.toAd(year, month, day);
        return LocalDate.of(ad[0], ad[1], ad[2]);
    }

    /** The date so many days later, or earlier for a negative number. */
    public NepaliDate plusDays(int days) {
        return new NepaliDate(Native.addDays(year, month, day, days));
    }

    /**
     * The date as text. {@code "%d %B %Y"} gives "16 Poush 2083" and {@code "%D %N %K"} gives "१६ पौष २०८३".
     * Also %m, %b, %e, %y, %A (weekday), %n (month number in Nepali) and %G (weekday in Nepali).
     */
    public String format(String pattern) {
        return Native.format(year, month, day, pattern);
    }

    /** The fiscal year from Shrawan to Ashadh, such as "2083/84". */
    public String getFiscalYear() {
        return Native.fiscalYear(year, month, day);
    }

    /** 1 (Shrawan to Ashwin) to 4 (Baisakh to Ashadh). */
    public int getFiscalQuarter() {
        return Native.fiscalQuarter(year, month, day);
    }

    /**
     * The panchang of the day in Kathmandu, from sunrise to the next sunrise: tithi, nakshatra, yoga, karana, sunrise
     * and more.
     *
     * @return maps, lists, String, Long, Boolean and null. A moment is text in Nepal time such as
     *     "2027-01-02T14:40:04+05:45", for {@link java.time.OffsetDateTime#parse(CharSequence)}.
     */
    public Map<String, Object> panchang() {
        return Native.panchang(year, month, day);
    }

    /** The holidays and festivals of a BS year, in the order of their days. */
    public static List<Map<String, Object>> festivals(int year) {
        return festivals(year, false);
    }

    /**
     * The holidays and festivals of a BS year from 1 to 9999: "name", "name_np", "holiday", "bs" and "ad".
     *
     * @param astronomical take the year of the astronomical calendar. Years outside 1975 to 2100 always are.
     */
    public static List<Map<String, Object>> festivals(int year, boolean astronomical) {
        return Native.festivals(year, astronomical);
    }

    /**
     * Use corrected month lengths for the whole program.
     *
     * @param json such as {@code {"2083": [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30]}}. {@code "confirmed": 2084}
     *     beside the years is the last year that is final; it can be the only key.
     */
    public static void setCalendar(String json) {
        Native.setCalendar(json);
    }

    /** Go back to the built-in calendar. */
    public static void resetCalendar() {
        Native.resetCalendar();
    }

    /** The last BS year whose calendar is final. */
    public static int confirmedYear() {
        return Native.confirmedYear();
    }

    /** Whether the calendar of this year is final. In a later year the date can still move by a day. */
    public boolean isConfirmed() {
        return year <= confirmedYear();
    }

    @Override
    public int compareTo(NepaliDate other) {
        int order = Integer.compare(year, other.year);
        if (order == 0) order = Integer.compare(month, other.month);
        return order == 0 ? Integer.compare(day, other.day) : order;
    }

    @Override
    public boolean equals(Object other) {
        return other instanceof NepaliDate && compareTo((NepaliDate) other) == 0;
    }

    @Override
    public int hashCode() {
        return (year * 16 + month) * 32 + day;
    }

    /** "2083-09-16". */
    @Override
    public String toString() {
        return String.format(java.util.Locale.ROOT, "%04d-%02d-%02d", year, month, day);
    }
}
