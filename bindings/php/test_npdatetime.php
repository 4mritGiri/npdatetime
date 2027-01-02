<?php

echo "Testing NepaliDate PHP Extension\n";
echo "=================================\n\n";

// Test 1: Create a Nepali date
echo "Test 1: Create date (2077-05-19)\n";
$date = new NepaliDate(2077, 5, 19);
echo "Created: " . $date . "\n";
echo "Year: " . $date->get_year() . "\n";
echo "Month: " . $date->get_month() . "\n";
echo "Day: " . $date->get_day() . "\n\n";

// Test 2: Convert to Gregorian
echo "Test 2: Convert to Gregorian\n";
$gregorian = $date->to_gregorian();
echo "AD Date: " . $gregorian[0] . "-" . $gregorian[1] . "-" . $gregorian[2] . "\n\n";

// Test 3: Create from Gregorian
echo "Test 3: Create from Gregorian (2020-09-04)\n";
$date2 = NepaliDate::from_gregorian(2020, 9, 4);
echo "BS Date: " . $date2 . "\n\n";

// Test 4: Today's date
echo "Test 4: Today's date\n";
$today = NepaliDate::today();
echo "Today (BS): " . $today . "\n";
$today_ad = $today->to_gregorian();
echo "Today (AD): " . $today_ad[0] . "-" . $today_ad[1] . "-" . $today_ad[2] . "\n\n";

// Test 5: Format
echo "Test 5: Format date\n";
echo "Formatted: " . $date->format("%Y-%m-%d") . "\n\n";

// Test 6: Panchang and festivals
echo "Test 6: Panchang and festivals\n";
$day = (new NepaliDate(2083, 9, 18))->panchang();
echo "Tithi: " . $day['tithi'][0]['name'] . " until " . $day['tithi'][0]['end'] . "\n";
$tika = array_values(array_filter(NepaliDate::festivals(2083), fn($x) => $x['name'] === 'Tihar (Bhai Tika)'))[0];
if ($day['ad'] !== [2027, 1, 2] || $tika['ad'] !== [2026, 11, 11]) {
    echo "FAILED\n";
    exit(1);
}
echo "Bhai Tika: " . implode("-", $tika['ad']) . "\n\n";

// Test 7: The names of earlier releases, and numbers that are no date
echo "Test 7: Names and wrong numbers\n";
if ($date->getYear() !== $date->get_year() || $date->getMonth() !== 5 || $date->getDay() !== 19
    || $date->toGregorian() !== [2020, 9, 4] || (string) NepaliDate::fromGregorian(2020, 9, 4) !== '2077-05-19'
    || $gregorian !== [2020, 9, 4] || (string) $date2 !== '2077-05-19') {
    echo "FAILED\n";
    exit(1);
}
foreach ([[2083, 257, 1], [2083, 13, 1], [1974, 1, 1]] as $wrong) {
    try {
        new NepaliDate(...$wrong);
    } catch (Exception $e) {
        echo "Refused: " . $e->getMessage() . "\n";
        continue;
    }
    echo "FAILED\n";
    exit(1);
}

echo "\nAll tests passed!\n";
