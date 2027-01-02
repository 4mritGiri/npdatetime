/* Build and run: make test-c */
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

#include "npdatetime.h"

static void must(int ok, const char *what) {
    if (!ok) {
        fprintf(stderr, "FAILED: %s\n", what);
        exit(1);
    }
}

static void works(char *reason, const char *what) {
    if (reason) fprintf(stderr, "%s\n", reason);
    must(reason == NULL, what);
}

static void fails(char *reason, const char *part) {
    must(reason && strstr(reason, part), part);
    npdt_free(reason);
}

static void same(char *text, const char *expected) {
    must(text && strcmp(text, expected) == 0, expected);
    npdt_free(text);
}

int main(void) {
    int date[3], number;
    char *text;

    works(npdt_to_ad(2083, 9, 16, date), "to AD");
    must(date[0] == 2026 && date[1] == 12 && date[2] == 31, "2026-12-31");
    works(npdt_from_ad(2026, 12, 31, date), "from AD");
    must(date[0] == 2083 && date[1] == 9 && date[2] == 16, "2083-09-16");
    works(npdt_add_days(2083, 9, 16, -16, date), "add days");
    must(date[0] == 2083 && date[1] == 8 && date[2] == 29, "2083-08-29");
    works(npdt_today(date), "today");
    works(npdt_days_in_month(2083, 8, &number), "days in month");
    must(number == 29, "29 days");

    works(npdt_format(2083, 9, 16, "%d %B %Y, %A", &text), "format");
    same(text, "16 Poush 2083, Bihibaar");
    works(npdt_format(2083, 9, 16, "%D %N %K", &text), "format in Nepali");
    same(text, "१६ पौष २०८३");
    works(npdt_fiscal_year(2083, 9, 16, &text), "fiscal year");
    same(text, "2083/84");
    works(npdt_fiscal_quarter(2083, 9, 16, &number), "fiscal quarter");
    must(number == 2, "second quarter");

    works(npdt_panchang(2083, 9, 18, &text), "panchang");
    must(strstr(text, "\"ad\":\"2027-01-02\"") && strstr(text, "+05:45\""), "panchang");
    npdt_free(text);
    works(npdt_festivals(2083, 0, &text), "festivals");
    must(strstr(text, "\"bs\":\"2083-07-25\",\"ad\":\"2026-11-11\"") != NULL, "Bhai Tika");
    npdt_free(text);

    fails(npdt_to_ad(2083, 13, 1, date), "Month");
    fails(npdt_to_ad(2083, 257, 1, date), "257");
    fails(npdt_to_ad(1974, 1, 1, date), "before");
    fails(npdt_to_ad(2000000000, 1, 1, date), "2000000000");
    fails(npdt_from_ad(1900, 1, 1, date), "before");
    fails(npdt_add_days(2083, 1, 1, 2000000000, date), "days");
    fails(npdt_days_in_month(1974, 1, &number), "before");
    fails(npdt_to_ad(2083, 1, 1, NULL), "NULL");
    fails(npdt_format(2083, 1, 1, NULL, &text), "NULL");
    fails(npdt_format(2083, 1, 1, "\xff", &text), "UTF-8");

    fails(npdt_set_calendar("{\"2083\": [1]}"), "");
    works(npdt_set_calendar("{\"2083\": [31, 31, 32, 31, 31, 31, 30, 29, 29, 30, 30, 30]}"), "own calendar");
    works(npdt_days_in_month(2083, 9, &number), "days of the own calendar");
    must(number == 29, "29 days in Poush");
    npdt_reset_calendar();
    works(npdt_days_in_month(2083, 9, &number), "days of the built-in calendar");
    must(number == 30, "30 days in Poush");

    must(npdt_confirmed_year() >= 2083, "a last final year");
    works(npdt_set_calendar("{\"confirmed\": 2090}"), "a later final year");
    must(npdt_confirmed_year() == 2090, "2090 is final");
    npdt_reset_calendar();
    must(npdt_confirmed_year() < 2090, "2090 is not final");

    printf("npdatetime %s: the C functions work\n", npdt_version());
    return 0;
}
