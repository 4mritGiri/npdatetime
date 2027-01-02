/* tslint:disable */
/* eslint-disable */

/**
 * Astronomical Bikram Sambat date for JavaScript
 */
export class BsDate {
    free(): void;
    [Symbol.dispose](): void;
    static fromGregorian(year: number, month: number, day: number): BsDate;
    /**
     * The day on which each month of a year begins, and the next year: 13 numbers, in days from
     * 1 January 1970. With them any date of the year is found without asking again.
     */
    static monthStarts(year: number): Int32Array;
    /**
     * Create a new astronomical BS date
     */
    constructor(year: number, month: number, day: number);
    /**
     * The panchang of the day in Kathmandu, from sunrise to the next sunrise
     *
     * @returns {object} tithi, nakshatra, yoga, karana and moonRashi are lists of
     *   {index, name, nameNp, start, end}; the first one is there at sunrise. All moments are
     *   milliseconds for `new Date()`. moonrise and moonset can be null.
     *
     * @example
     * const day = new BsDate(2083, 9, 18).panchang();
     * day.tithi[0].name;              // "Krishna Dashami"
     * new Date(day.sunrise);
     */
    panchang(): any;
    /**
     * Get the tithi of the day: the one at sunrise in Kathmandu, as in a printed calendar
     */
    tithi(): string;
    toGregorian(): Int32Array;
    toString(): string;
    readonly day: number;
    readonly month: number;
    readonly year: number;
}

/**
 * Nepali (Bikram Sambat) date for JavaScript
 */
export class NepaliDate {
    free(): void;
    [Symbol.dispose](): void;
    /**
     * Add days to the date
     *
     * @param {number} days - Number of days to add (can be negative)
     * @returns {NepaliDate} New date after adding days
     */
    addDays(days: number): NepaliDate;
    /**
     * Format the date as a string
     *
     * @param {string} format - Format string (strftime-style)
     * @returns {string} Formatted date string
     *
     * @example
     * const date = new NepaliDate(2077, 5, 19);
     * console.log(date.format("%d %B %Y")); // "19 Bhadra 2077"
     */
    format(format_str: string): string;
    /**
     * Format the date in Unicode Devanagari script
     */
    formatUnicode(): string;
    /**
     * Create NepaliDate from Gregorian (AD) date
     *
     * @param {number} year - Gregorian year
     * @param {number} month - Month (1-12)
     * @param {number} day - Day of month
     * @returns {NepaliDate} Converted Nepali date
     *
     * @example
     * const date = NepaliDate.fromGregorian(2020, 9, 4);
     * console.log(date.toString()); // "2077-05-19"
     */
    static fromGregorian(year: number, month: number, day: number): NepaliDate;
    /**
     * Create NepaliDate from an ordinal
     */
    static fromOrdinal(ordinal: number): NepaliDate;
    /**
     * Generate a visual month calendar
     */
    monthCalendar(): string;
    /**
     * Create a new Nepali date
     *
     * @param {number} year - Bikram Sambat year
     * @param {number} month - Month (1-12)
     * @param {number} day - Day of month
     * @returns {NepaliDate} New NepaliDate instance
     *
     * @example
     * const date = new NepaliDate(2077, 5, 19);
     * console.log(date.toString()); // "2077-05-19"
     */
    constructor(year: number, month: number, day: number);
    /**
     * The panchang of the day in Kathmandu, from sunrise to the next sunrise
     *
     * @returns {object} tithi, nakshatra, yoga, karana and moonRashi are lists of
     *   {index, name, nameNp, start, end}; the first one is there at sunrise. All moments are
     *   milliseconds for `new Date()`. moonrise and moonset can be null.
     *
     * @example
     * const day = new NepaliDate(2083, 9, 18).panchang();
     * day.tithi[0].name;              // "Krishna Dashami"
     * new Date(day.sunrise);
     */
    panchang(): any;
    /**
     * Get the tithi of the day: the one at sunrise in Kathmandu, as in a printed calendar
     *
     * @returns {string} Tithi name (e.g., "Shukla Pratipada")
     */
    tithi(): string;
    /**
     * Get the tithi at sunrise in Kathmandu with its paksha and index, start and end times in NPT
     */
    tithiDetails(): any;
    /**
     * Convert to Gregorian (AD) date
     *
     * @returns {Array<number>} [year, month, day]
     *
     * @example
     * const date = new NepaliDate(2077, 5, 19);
     * const [year, month, day] = date.toGregorian();
     * console.log(`${year}-${month}-${day}`); // "2020-9-4"
     */
    toGregorian(): Int32Array;
    /**
     * Get the ordinal representation of the date (days since 1975-01-01 BS)
     */
    toOrdinal(): number;
    /**
     * String representation
     */
    toString(): string;
    /**
     * Get today's Nepali date
     *
     * @returns {NepaliDate} Today's date in BS
     */
    static today(): NepaliDate;
    /**
     * Get the day
     */
    readonly day: number;
    /**
     * Get the fiscal quarter (1-4)
     */
    readonly fiscalQuarter: number;
    /**
     * Get the Nepali Fiscal Year (e.g., "2080/81")
     */
    readonly fiscalYear: string;
    /**
     * Whether the calendar of this year is final. In a later year the date can still move by a day.
     */
    readonly isConfirmed: boolean;
    /**
     * Get the month (1-12)
     */
    readonly month: number;
    /**
     * Get the year
     */
    readonly year: number;
}

/**
 * The last BS year whose calendar is final.
 */
export function confirmedYear(): number;

/**
 * The holidays and festivals of a BS year, in the order of their days
 *
 * @param {number} bsYear - 1 to 9999
 * @param {boolean} [astronomical] - Take the year of the astronomical calendar. Years outside 1975-2100 always are.
 * @returns {Array} [{name, nameNp, holiday, bs: [year, month, day], ad: [year, month, day]}]
 *
 * @example
 * festivals(2083).find((x) => x.name === "Tihar (Bhai Tika)").ad; // [2026, 11, 11]
 */
export function festivals(bs_year: number, astronomical?: boolean | null): Array<any>;

/**
 * Initialize WASM module
 */
export function init(): void;

/**
 * The moon as it is seen from Kathmandu at a moment
 *
 * @param {number} moment - Milliseconds since 1970, as in Date
 * @returns {Object} Degrees: azimuth (from north by east), altitude, elongation (from the sun), and litEdge and north
 *   (from straight up towards the left). distance in km, lit from 0 to 100. Moments: nextNew, nextFull, and rise, highest
 *   and set of the way over the sky that it is on, or of the next one when up is false. highestAltitude in degrees.
 *
 * @example
 * moon(Date.now()).altitude; // below 0 it is down
 */
export function moon(moment: number): any;

/**
 * The names of a phase
 *
 * @param {number} elongation - From the sun to the moon, in degrees: 0 at new moon, 180 at full moon
 * @returns {Object} {name, nameNp, tithi, tithiNp}
 */
export function moonPhase(elongation: number): any;

/**
 * The panchang of an AD date. See `NepaliDate.panchang()`.
 */
export function panchang(year: number, month: number, day: number): any;

/**
 * Go back to the built-in calendar.
 */
export function resetCalendar(): void;

/**
 * The equinoxes and solstices of an AD year
 *
 * @returns {Array} Four of {name, nameNp, at}, from March to December. `at` is a moment in milliseconds.
 */
export function seasons(year: number): Array<any>;

/**
 * Use corrected BS years for every conversion.
 *
 * @param {string} json - Month lengths: {"2083": [31, 31, ...]},
 *   [{"year": 2083, "months": [31, 31, ...]}], or either of them under the key "years".
 *   "confirmed": 2084 in an object is the last year that is final
 * @returns {string} JSON of the years that now differ from the built-in calendar
 * @throws {string} when the data cannot be right; the calendar stays as it was
 */
export function setCalendar(json: string): string;

/**
 * The sky over Kathmandu at a moment: the sun, the moon, the planets and how the stars are turned
 *
 * @param {number} moment - Milliseconds since 1970, as in Date
 * @returns {Object} sun and moon: {azimuth, altitude, distance}, in degrees and km. planets: the same with name, nameNp and
 *   magnitude, from Mercury to Saturn. stars: nine numbers, the rows of a matrix. Multiplied with the direction of a star in
 *   the coordinates of 2000 (x to ascension 0, y to 6 hours, z to the pole) they give how far it is to the east, north and up.
 *
 * @example
 * sky(Date.now()).sun.altitude; // below 0 it is night
 */
export function sky(moment: number): any;

/**
 * The light of an AD date in Kathmandu
 *
 * @returns {Object} Moments: astronomicalDawn, nauticalDawn and civilDawn (the sun is 18, 12 and 6 degrees below the
 *   horizon), sunrise, noon (the sun is highest), sunset, civilDusk, nauticalDusk and astronomicalDusk
 */
export function sunDay(year: number, month: number, day: number): any;

export type InitInput = RequestInfo | URL | Response | BufferSource | WebAssembly.Module;

export interface InitOutput {
    readonly memory: WebAssembly.Memory;
    readonly __wbg_bsdate_free: (a: number, b: number) => void;
    readonly bsdate_day: (a: number) => number;
    readonly bsdate_fromGregorian: (a: number, b: number, c: number, d: number) => void;
    readonly bsdate_month: (a: number) => number;
    readonly bsdate_monthStarts: (a: number, b: number) => void;
    readonly bsdate_new: (a: number, b: number, c: number, d: number) => void;
    readonly bsdate_panchang: (a: number, b: number) => void;
    readonly bsdate_tithi: (a: number, b: number) => void;
    readonly bsdate_toGregorian: (a: number, b: number) => void;
    readonly bsdate_toString: (a: number, b: number) => void;
    readonly bsdate_year: (a: number) => number;
    readonly confirmedYear: () => number;
    readonly festivals: (a: number, b: number, c: number) => void;
    readonly init: () => void;
    readonly moon: (a: number, b: number) => void;
    readonly moonPhase: (a: number) => number;
    readonly nepalidate_addDays: (a: number, b: number, c: number) => void;
    readonly nepalidate_fiscalQuarter: (a: number) => number;
    readonly nepalidate_fiscalYear: (a: number, b: number) => void;
    readonly nepalidate_format: (a: number, b: number, c: number, d: number) => void;
    readonly nepalidate_formatUnicode: (a: number, b: number) => void;
    readonly nepalidate_fromGregorian: (a: number, b: number, c: number, d: number) => void;
    readonly nepalidate_fromOrdinal: (a: number, b: number) => void;
    readonly nepalidate_isConfirmed: (a: number) => number;
    readonly nepalidate_monthCalendar: (a: number, b: number) => void;
    readonly nepalidate_new: (a: number, b: number, c: number, d: number) => void;
    readonly nepalidate_panchang: (a: number, b: number) => void;
    readonly nepalidate_tithi: (a: number, b: number) => void;
    readonly nepalidate_tithiDetails: (a: number, b: number) => void;
    readonly nepalidate_toGregorian: (a: number, b: number) => void;
    readonly nepalidate_toOrdinal: (a: number) => number;
    readonly nepalidate_toString: (a: number, b: number) => void;
    readonly nepalidate_today: (a: number) => void;
    readonly panchang: (a: number, b: number, c: number, d: number) => void;
    readonly resetCalendar: () => void;
    readonly seasons: (a: number, b: number) => void;
    readonly setCalendar: (a: number, b: number, c: number) => void;
    readonly sky: (a: number, b: number) => void;
    readonly sunDay: (a: number, b: number, c: number, d: number) => void;
    readonly __wbg_nepalidate_free: (a: number, b: number) => void;
    readonly nepalidate_year: (a: number) => number;
    readonly nepalidate_month: (a: number) => number;
    readonly nepalidate_day: (a: number) => number;
    readonly __wbindgen_export: (a: number, b: number) => number;
    readonly __wbindgen_export2: (a: number, b: number, c: number, d: number) => number;
    readonly __wbindgen_export3: (a: number, b: number, c: number) => void;
    readonly __wbindgen_export4: (a: number) => void;
    readonly __wbindgen_add_to_stack_pointer: (a: number) => number;
    readonly __wbindgen_start: () => void;
}

export type SyncInitInput = BufferSource | WebAssembly.Module;

/**
 * Instantiates the given `module`, which can either be bytes or
 * a precompiled `WebAssembly.Module`.
 *
 * @param {{ module: SyncInitInput }} module - Passing `SyncInitInput` directly is deprecated.
 *
 * @returns {InitOutput}
 */
export function initSync(module: { module: SyncInitInput } | SyncInitInput): InitOutput;

/**
 * If `module_or_path` is {RequestInfo} or {URL}, makes a request and
 * for everything else, calls `WebAssembly.instantiate` directly.
 *
 * @param {{ module_or_path: InitInput | Promise<InitInput> }} module_or_path - Passing `InitInput` directly is deprecated.
 *
 * @returns {Promise<InitOutput>}
 */
export default function __wbg_init (module_or_path?: { module_or_path: InitInput | Promise<InitInput> } | InitInput | Promise<InitInput>): Promise<InitOutput>;
