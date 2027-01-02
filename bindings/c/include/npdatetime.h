/*
 * npdatetime: Nepali (Bikram Sambat, BS) dates for C, and for every language that can call C.
 *
 * A date is three numbers: year, month 1 to 12, day. BS years start at 1975. They follow the official calendar to
 * 2100; later years, to 9999, are calculated from the sun and can be a day off.
 * Functions that return char * return NULL when they worked, or the reason when they did not.
 * Give that text, and every text written to a char **, back to npdt_free(). All text is UTF-8.
 * Any thread may call any function.
 */
#ifndef NPDATETIME_H
#define NPDATETIME_H

#ifdef __cplusplus
extern "C" {
#endif

/* "0.2.15". Do not free this one. */
const char *npdt_version(void);
void npdt_free(char *text);

char *npdt_to_ad(int year, int month, int day, int ad[3]);
char *npdt_from_ad(int year, int month, int day, int bs[3]);
/* Today in Nepal. */
char *npdt_today(int bs[3]);
/* days can be negative. */
char *npdt_add_days(int year, int month, int day, int days, int result[3]);
char *npdt_days_in_month(int year, int month, int *days);

/* %Y %m %d %B %b %A %y %e, and in Nepali %K %n %D %N %G. "%d %B %Y" gives "16 Poush 2083". */
char *npdt_format(int year, int month, int day, const char *pattern, char **result);
/* "2083/84", from Shrawan to Ashadh. */
char *npdt_fiscal_year(int year, int month, int day, char **result);
char *npdt_fiscal_quarter(int year, int month, int day, int *quarter);

/*
 * JSON. Moments are in Nepal time, "2027-01-02T14:40:04+05:45"; dates are "2083-09-18".
 * npdt_panchang: an object with the tithi, nakshatra, yoga, karana, sunrise and more of a day in Kathmandu.
 * npdt_festivals: a list of {"name", "name_np", "holiday", "bs", "ad"} for a BS year from 1 to 9999.
 * astronomical: 0 for the official calendar, 1 for the astronomical one. Years outside 1975 to 2100 always use that.
 */
char *npdt_panchang(int year, int month, int day, char **json);
char *npdt_festivals(int bs_year, int astronomical, char **json);

/*
 * Corrected month lengths for the whole process, as JSON: {"2083": [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30]}.
 * "confirmed": 2084 beside the years is the last year that is final; it can be the only key.
 * Data that cannot be right is refused, and the calendar stays as it was.
 */
char *npdt_set_calendar(const char *json);
void npdt_reset_calendar(void);
/* The last BS year whose calendar is final. A date in a later year can still move by a day. */
int npdt_confirmed_year(void);

#ifdef __cplusplus
}
#endif
#endif
