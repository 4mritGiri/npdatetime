// Written by scripts/build-llms.mjs from the list of options: npm run llms

/** A chosen day. Year, month and day are BS, whatever the field shows. */
export interface PickedDate {
  year: number;
  month: number;
  day: number;
  /** The AD date as [year, month, day]. */
  toGregorian(): [number, number, number];
  /** "%d %B %Y" in English. */
  format(pattern?: string): string;
  /** The same in Nepali. */
  formatUnicode(pattern?: string): string;
  /** BS, as YYYY-MM-DD. */
  toString(): string;
}

export interface ThemeOptions {
  /** Brand colour. Default: null */
  brandColor?: string | null;
  /** Holiday colour. Default: null */
  holidayColor?: string | null;
  /** Corners. Default: "slight" */
  corners?: "slight" | "square" | "round";
  /** Selected day. Default: "box" */
  selectedDay?: "box" | "pill";
  /** Month and year. Default: "boxed" */
  monthYearStyle?: "boxed" | "filled" | "plain";
  /** Shadow. Default: "soft" */
  shadow?: "soft" | "strong" | "none";
}

/** Everything is optional. Dates may be written as "BS:2083-01-01" or "AD:2026-04-14". */
export interface NepaliDatePickerOptions {
  /** Kind of field. Default: "date" */
  kind?: "date" | "range" | "period";
  /** Calendar of the submitted value. Default: null */
  mode?: null | "BS" | "AD";
  /** Calendars. Default: "both" */
  calendars?: "both" | "bs" | "ad";
  /** Calendar shown first. Default: null */
  displayCalendar?: null | "BS" | "AD";
  /** Hours and minutes. For one date only. Default: false */
  includeTime?: boolean;
  /** Language. Default: "en" */
  language?: "en" | "np";
  /** Digits. Default: "auto" */
  digits?: "auto" | "latin";
  /** Date format. long, or a pattern of %Y %m %d %B %b %A. Default: "long" */
  format?: string;
  /** Input shows. Default: "one" */
  inputShows?: "one" | "both";
  /** Weekday and fiscal quarter under the field. Default: true */
  showFiscalQuarter?: boolean;
  /** Example date as placeholder. Default: true */
  showPlaceholder?: boolean;
  /** Example date under an empty field. When the placeholder does not show one. Default: true */
  showHint?: boolean;
  /** Today inside an empty field. Default: true */
  showInputToday?: boolean;
  /** Day box shows. Default: "one" */
  dayBoxShows?: "one" | "both";
  /** BS/AD switch. Default: false */
  showCalendarSwitch?: boolean;
  /** Calendar heading. Default: "year-month" */
  headerOrder?: "year-month" | "month-year";
  /** Week starts. Default: 0 */
  weekStart?: 0 | 1 | 6;
  /** Weekly off. Default: [0,6] */
  weeklyOff?: number[];
  /** Days of the months before and after. Default: true */
  showNeighbourDays?: boolean;
  /** Mark holidays. Default: true */
  showHolidays?: boolean;
  /** Holidays. Default: {} */
  holidayNames?: Record<string, string>;
  /** Tithi beside a date. Default: false */
  showTithi?: boolean;
  /** Today button. Default: true */
  showTodayButton?: boolean;
  /** Clear button. Default: true */
  showClearButton?: boolean;
  /** Close after a day is chosen. Default: true */
  closeOnSelect?: boolean;
  /** Calendar opens. Default: "auto" */
  position?: "auto" | "top";
  /** First date. Default: null */
  minDate?: string | null;
  /** Last date. Default: null */
  maxDate?: string | null;
  /** No past dates. Default: false */
  disablePastDates?: boolean;
  /** No future dates. Default: false */
  disableFutureDates?: boolean;
  /** No weekly off days. Default: false */
  disableWeekends?: boolean;
  /** Blocked weekdays. Default: [] */
  disabledDays?: number[];
  /** Blocked dates. Default: [] */
  disabledDates?: string[];
  /** Closed periods. Leave from or to empty for no limit. Default: [] */
  closedPeriods?: { from?: string; to?: string; message?: string }[];
  /** A date that is not allowed. Default: "prevent" */
  onDateDisabled?: "prevent" | "warn";
  /** Warn on a holiday or weekly off. Default: false */
  warnNonWorking?: boolean;
  /** Warn when the BS year is not final yet. For maturity dates and contracts. Default: false */
  warnUnconfirmed?: boolean;
  /** Known date, such as a date of birth. Default: false */
  knownDate?: boolean;
  /** Tenor buttons, in days. Default: [] */
  tenorDays?: number[];
  /** Count from the field named. Default: null */
  baseField?: string | null;
  /** Theme. Default: "auto" */
  theme?: "auto" | "light" | "dark" | "system" | "admin";
  /** Density. Default: "comfortable" */
  density?: "comfortable" | "compact";
  /** Pretend today is. An AD date, for trying things here. It is not in the copied code. Default: null */
  todayAD?: string | null;
  /** Time zone. Default: null */
  timezone?: string | null;
  /** Corrected BS month lengths. For the whole page. Default: null */
  calendarData?: Record<string, number[]> | { year: number; months: number[] }[] | string | null;
  themeOptions?: ThemeOptions;
  /** The second input of a range or period, or its selector. */
  endInput?: HTMLInputElement | string | null;
  /** A date object, {start, end} for a range or period, or null. The text for the server is in picker.input.value. */
  onChange?: ((value: PickedDate | { start: PickedDate; end: PickedDate } | null, picker: NepaliDatePicker) => void) | null;
  onOpen?: ((picker: NepaliDatePicker) => void) | null;
  onClose?: ((picker: NepaliDatePicker) => void) | null;
}

export class NepaliDatePicker {
  constructor(element: HTMLInputElement | string, options?: NepaliDatePickerOptions);
  /** The input of the page. Its value is what the form sends. */
  readonly input: HTMLInputElement;
  readonly endInput?: HTMLInputElement | null;
  readonly isOpen: boolean;
  /** What onChange receives. */
  readonly selected: PickedDate | { start: PickedDate; end: PickedDate } | null;
  open(): void;
  close(returnFocus?: boolean): void;
  toggle(): void;
  /** YYYY-MM-DD in the calendar of mode, or "" for none. onChange is not called. */
  setValue(text: string | null): void;
  selectToday(): void;
  clear(): void;
  /** Remove the picker and put the input back as it was. */
  destroy(): void;

  /** The picker of an input. */
  static readonly instances: Map<HTMLInputElement, NepaliDatePicker>;
  /** Give every input that matches a picker, now and when the page adds more. */
  static init(selector?: string, options?: NepaliDatePickerOptions): void;
  /** Give the browser's own date inputs this picker. */
  static replaceDateInputs(options?: NepaliDatePickerOptions, selector?: string): void;
  /** The last BS year whose calendar is final. */
  static readonly confirmedYear: number;
  static destroyWithin(container: Element | null): void;
  /** Correct the BS calendar of every picker: the address of a JSON document, or its content. Null is the built-in one. */
  static useCalendar(source: string | object | null): Promise<unknown>;
}

export default NepaliDatePicker;
