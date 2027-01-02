package npdatetime;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.time.DateTimeException;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.Test;

class NepaliDateTest {
    private final NepaliDate date = NepaliDate.of(2083, 9, 16);

    @Test
    void convertsBothWays() {
        assertEquals(LocalDate.of(2026, 12, 31), date.toLocalDate());
        assertEquals(date, NepaliDate.from(LocalDate.of(2026, 12, 31)));
        assertEquals(date, NepaliDate.parse("2083-09-16"));
        for (LocalDate ad = LocalDate.of(1918, 4, 13); ad.getYear() < 2044; ad = ad.plusDays(1)) {
            assertEquals(ad, NepaliDate.from(ad).toLocalDate());
        }
    }

    @Test
    void writesDates() {
        assertEquals("2083-09-16", date.toString());
        assertEquals("16 Poush 2083", date.format("%d %B %Y"));
        assertEquals("१६ पौष २०८३", date.format("%D %N %K"));
        assertEquals("2083/84", date.getFiscalYear());
        assertEquals(2, date.getFiscalQuarter());
    }

    @Test
    void counts() {
        assertEquals("2083-10-01", date.plusDays(15).toString());
        assertEquals("2083-08-29", date.plusDays(-16).toString());
        assertEquals(29, NepaliDate.daysInMonth(2083, 8));
        assertTrue(date.compareTo(date.plusDays(1)) < 0);
        assertEquals(date.hashCode(), NepaliDate.of(2083, 9, 16).hashCode());
        assertTrue(NepaliDate.today().compareTo(date) > 0);
    }

    @Test
    void refusesWhatDoesNotExist() {
        assertThrows(DateTimeException.class, () -> NepaliDate.of(2083, 13, 1));
        assertThrows(DateTimeException.class, () -> NepaliDate.of(2083, 257, 1));
        assertThrows(DateTimeException.class, () -> NepaliDate.of(2083, 8, 30));
        assertThrows(DateTimeException.class, () -> NepaliDate.parse("? 2083-08-30"));
        assertThrows(DateTimeException.class, () -> NepaliDate.from(LocalDate.of(1800, 1, 1)));
        assertThrows(DateTimeException.class, () -> NepaliDate.setCalendar("{\"2083\": [1]}"));
    }

    @Test
    void panchangAndFestivals() {
        Map<String, Object> day = NepaliDate.of(2083, 9, 18).panchang();
        assertEquals("2027-01-02", day.get("ad"));
        Map<?, ?> tithi = (Map<?, ?>) ((List<?>) day.get("tithi")).get(0);
        assertTrue(OffsetDateTime.parse((String) tithi.get("end")).toInstant()
                .isAfter(OffsetDateTime.parse((String) day.get("sunrise")).toInstant()));
        assertTrue(NepaliDate.festivals(2083).stream()
                .anyMatch(x -> "Tihar (Bhai Tika)".equals(x.get("name")) && "2026-11-11".equals(x.get("ad"))));
        assertTrue(NepaliDate.festivals(2500, true).size() > 20);
    }

    @Test
    void ownCalendar() {
        NepaliDate.setCalendar("{\"2083\": [31, 31, 32, 31, 31, 31, 30, 29, 29, 30, 30, 30]}");
        try {
            assertEquals(29, NepaliDate.daysInMonth(2083, 9));
        } finally {
            NepaliDate.resetCalendar();
        }
        assertEquals(30, NepaliDate.daysInMonth(2083, 9));
    }

    @Test
    void finalYears() {
        assertTrue(NepaliDate.of(2083, 1, 1).isConfirmed());
        assertTrue(!NepaliDate.of(2100, 1, 1).isConfirmed());
        NepaliDate.setCalendar("{\"confirmed\": 2100}");
        try {
            assertTrue(NepaliDate.of(2100, 1, 1).isConfirmed());
        } finally {
            NepaliDate.resetCalendar();
        }
    }
}
