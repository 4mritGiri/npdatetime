# 🗓️ Nepali Date Picker

A modern, production-ready date picker for Nepali (Bikram Sambat) and Gregorian calendars. Beautiful, accessible, and easy to use.

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](https://opensource.org/licenses/MIT)
[![Version](https://img.shields.io/badge/version-0.3.0-green.svg)]()
[![](https://data.jsdelivr.com/v1/package/npm/@4mritgiri/npdatetime/badge)](https://www.jsdelivr.com/package/npm/@4mritgiri/npdatetime)

> **Future BS dates can change.** Nepal finalizes the calendar of each year only shortly before the year begins. Update
> npdatetime every year, or [use your own calendar data](#your-own-calendar-data). For contracts, store the AD date too.
> [More about future years](https://4mritgiri.github.io/npdatetime/accuracy/#future-years)

## ✨ Features

- ⌨️ **Type or click** - Reads dates the way people write them, in English or Nepali: `17 poush 2083`, `१७ पुस २०८३`, `Jan 1 2027`, `2083/09/17`, `+90`, `today`. A date that does not exist is refused with the reason, never moved to another day
- 📅 **BS and AD** - Both calendars, BS only or AD only. The form always receives the same ISO date, whatever is shown
- 📆 **Date, range or fiscal period** - One date, a range with shortcuts, or a fiscal month, quarter or year
- 🏦 **For banks and government** - First and last date, closed periods, no past or future dates, blocked dates and weekdays, holidays, tenor buttons, next working day
- 🌐 **Nepali and English** - Month names, digits and messages
- ♿ **Accessible** - Full keyboard use, screen reader labels, readable contrast with any brand colour
- 📱 **Responsive** - A sheet at the bottom of the screen on phones
- 🎨 **Theming** - Light, dark and system, brand colour, corners, density
- 🕒 **Time** - Hours and minutes with the date
- 🌙 **Tithi** - The lunar day beside a date
- 🧩 **Works in any page** - The page's own table, button and input styles stay out of the picker
- 🚀 **Zero Dependencies** - Plain JavaScript; the WASM library is loaded only to show the tithi
- ⚡ **Auto-Init** - Initialize via `type="npdate"` or `data-npdate`

## 🚀 Quick Start

### Installation

#### Via NPM (Recommended)

```bash
npm install @4mritgiri/npdatetime
```

#### Via CDN

You can use the library directly via CDN without installing:

```html
<!-- CSS -->
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@4mritgiri/npdatetime@0.3.0/picker.css">

<!-- JS Module -->
<script type="module">
  import NepaliDatePicker from 'https://cdn.jsdelivr.net/npm/@4mritgiri/npdatetime@0.3.0/picker.js';

  // Auto-initialize inputs
  NepaliDatePicker.init();
</script>
```

#### Manual Installation

1. Copy the following files to your project:
   - `picker.js`
   - `picker.css`
   - `pkg/` directory (WASM files)

2. Include in your HTML:

```html
<link rel="stylesheet" href="picker.css">
<script type="module">
  import NepaliDatePicker from './picker.js';
</script>
```

### Basic Usage

#### Automatic Initialization

Simply add `type="npdate"` or `data-npdate` to your inputs:

```html
<!-- Nepali Date (BS) -->
<input type="npdate" data-mode="BS" data-language="en">

<!-- With Nepali numerals -->
<input type="npdate" data-mode="BS" data-language="np">

<!-- Gregorian Date (AD) -->
<input type="npdate" data-mode="AD">
```

The library will automatically initialize all inputs on page load!

#### Manual Initialization

```javascript
import NepaliDatePicker from './picker.js';

// Create instance
const picker = new NepaliDatePicker('#my-input', {
  mode: 'BS',
  language: 'en',
  onChange: (date, picker) => {
    console.log('Selected:', date.format('%Y-%m-%d'));
  }
});

// Or initialize all npdate inputs manually
NepaliDatePicker.init();
```

### Playground

The [playground](https://4mritgiri.github.io/npdatetime/playground/) has the real
picker with every setting, and the code for it in HTML, JavaScript, React, Vue, Angular, Svelte, Django, Laravel, Spring, ASP.NET,
Symfony and PHP. It also has code that reads the submitted value in Python, Rust,
JavaScript, PHP and Symfony, shows how typed text is understood, and compares the picker
with the Rust library.

### AI assistants

[`llms.txt`](llms.txt) is in the package: what an assistant needs to add a field, with every
option, its values and its Django name. "AI prompt" in the playground writes a prompt with
the settings chosen there. `npm run llms` writes the file again after an option changes.

## 📖 API Reference

### Constructor

```javascript
new NepaliDatePicker(element, options)
```

**Parameters:**
- `element` (string | HTMLElement) - CSS selector or DOM element
- `options` (object) - Configuration options

### Options

The original input keeps its `name` and holds the submitted value, always
`YYYY-MM-DD` in the calendar given by `mode` (with ` HH:MM` when time is on, and
as `start to end` for a range). People read and type in a second input beside it.

#### Calendar and value

| Option | Default | Description |
|--------|---------|-------------|
| `mode` | `'AD'` | Calendar of the submitted value: `'BS'` or `'AD'`. Also read from `data-mode`, or from `_bs` in the input's name, id or class |
| `displayCalendar` | see text | Calendar shown first. Default: `mode` when it is given, otherwise BS |
| `calendars` | `'both'` | `'both'`, `'bs'` or `'ad'`. The last two show and accept one calendar only |
| `kind` | `'date'` | `'date'`, `'range'` or `'period'` (fiscal month, quarter or year) |
| `endInput` | `null` | Second input for the end of a range. Without it, one input holds `start to end` |
| `includeTime` | `false` | Hours and minutes with the date |

#### Display

| Option | Default | Description |
|--------|---------|-------------|
| `language` | `'en'` | `'np'` or `'en'` |
| `digits` | `'auto'` | `'auto'` follows the language, `'latin'` is always 0-9 |
| `format` | `'long'` | How the field shows a date. `'long'` is Poush 16, 2083 and Dec 31, 2026; or a pattern such as `'%Y-%m-%d'`, `'%d/%m/%Y'`, `'%d %B %Y'` |
| `inputShows`, `dayBoxShows` | `'one'` | `'both'` adds the other calendar's date |
| `showCalendarSwitch` | `false` | BS/AD switch in the picker |
| `headerOrder` | `'year-month'` | Heading of the calendar. `'month-year'` puts the month before the year |
| `showFiscalQuarter` | `true` | Weekday and fiscal quarter under the field. When it is off, no empty line is kept there; messages still appear |
| `showPlaceholder` | `true` | An example date in an empty field that has no placeholder of its own |
| `showInputToday` | `true` | "Today" in an empty field, beside the calendar icon. Hidden when today cannot be chosen |
| `showHint` | `true` | An example date under an empty field, when the placeholder does not show one |
| `weekStart` | `0` | First day of the week, 0 = Sunday |
| `weeklyOff` | `[0, 6]` | Days marked as weekly off |
| `showHolidays`, `holidayNames` | `true`, `{}` | Mark the dates in `holidayNames`, a map of date to name |
| `showNeighbourDays` | `true` | Days of the months before and after |
| `showTithi` | `false` | Lunar day beside a date |
| `showTodayButton`, `showClearButton` | `true` | Buttons under the calendar |

#### Allowed dates

Limits are compared as days, so they may be written in either calendar. A string
is read in the calendar of `mode`; `'BS:2083-01-01'` or `'AD:2026-04-14'` says
which one outright. Always check the same rules on the server.

| Option | Default | Description |
|--------|---------|-------------|
| `minDate`, `maxDate` | `null` | First and last date |
| `disablePastDates`, `disableFutureDates` | `false` | Nothing before, or after, today |
| `closedPeriods` | `[]` | `[{from, to, message}]`. Leave out `from` or `to` for no limit |
| `disabledDates` | `[]` | Single dates |
| `disabledDays` | `[]` | Weekdays, as `[0, 6]` or `['1-5']` |
| `disableWeekends` | `false` | The days in `weeklyOff` |
| `onDateDisabled` | `'prevent'` | `'warn'` accepts such a date with a warning |
| `warnNonWorking` | `false` | Warn on a holiday or weekly off and offer the next working day |
| `warnUnconfirmed` | `false` | Say so when the calendar of the BS year is not final yet. For maturity dates and contracts |
| `knownDate` | `false` | For a date of birth: shows the age, and asks when a year could be BS or AD |
| `tenorDays`, `baseField` | `[]`, `null` | Buttons such as +90 days, counted from the field with that id or name |
| `calendarData` | `null` | Corrected BS years or the address of a JSON document with them, for the whole page. See Your own calendar data |
| `todayAD`, `timezone` | browser's date | Today, as `YYYY-MM-DD` in AD, or the time zone to take it from |

#### Behaviour and look

| Option | Default | Description |
|--------|---------|-------------|
| `closeOnSelect` | `true` | Close after a day is chosen |
| `position` | `'auto'` | `'top'` prefers above the field |
| `density` | `'comfortable'` | or `'compact'` |
| `theme` | `'auto'` | `'auto'` follows `data-theme` on the page, else light; or `'light'`, `'dark'`, `'system'`, `'admin'` |
| `themeOptions` | `{}` | See Customization |
| `onChange(value, picker)` | `null` | `value` is a date object, `{start, end}` or `null` |
| `onOpen(picker)`, `onClose(picker)` | `null` | |

### Events

The original input sends `change` and `input` when its value changes,
`npd:ready` with `detail.picker` when the picker is attached, and
`npd:disabled-date` with `detail.date` and `detail.reason` when a date is refused.

### Keyboard

| Keys | Action |
|------|--------|
| `↓` in the field | Open the calendar |
| `Enter` in the field | Accept what was typed. Press it again to submit the form |
| Arrow keys, `Home`, `End` | Move by day or week, to the ends of the week |
| `Page Up`, `Page Down` | Move by month, with `Shift` by year |
| `Enter`, `Space` | Choose |
| `Esc` | Close, or leave the month or year grid |

### Methods

```javascript
// Open the picker
picker.open();

// Close the picker
picker.close();

// Select today's date
picker.selectToday();

// Clear the selection
picker.clear();

// Set the value, as YYYY-MM-DD in the calendar of `mode`
picker.setValue('2083-09-16');

// Show the other calendar. The submitted value does not change
picker.switchMode('BS' | 'AD');

// Remove the picker and restore the input
picker.destroy();

// Get the selected date: year, month, day (BS), toGregorian(), format()
const date = picker.selectedDate; // or picker.rangeStart and picker.rangeEnd
```

### Static Methods

```javascript
// Initialize all npdate inputs
NepaliDatePicker.init(selector?, options?);

// Give every <input type="date"> this picker, now and when the page adds more.
// They still submit an AD date (YYYY-MM-DD); min and max still count.
// The second argument adds inputs that hold the same text, such as Django admin's.
NepaliDatePicker.replaceDateInputs({ language: 'np' }, 'input.vDateField');

// Get instance from element
const picker = NepaliDatePicker.instances.get(element);
```

## 🎨 Customization

### Your own calendar data

If somebody else keeps the BS calendar, a bank for example, give their month lengths:

```javascript
await NepaliDatePicker.useCalendar('/api/bs-calendar.json'); // or the data itself; null: the built-in calendar
```

```json
{"2083": [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30]}
```

A list of `{"year": 2083, "months": [...]}` works too, and either form may be under
the key `"years"` of a larger document. Years that are left out stay as they are.

When the calendar of a later year is published and agrees with the built-in one, say that it is final. This can be the
only key, or stand beside the years:

```json
{"confirmed": 2084}
```

The data is checked first, and refused as a whole when a month does not have 29 to
32 days, or when a year became longer or shorter and the years after it, in the same
data, do not make up for it: every later date would silently move by a day.

The Rust library (WASM) reads and checks the data; then every picker on the page uses
it. The promise gives the years that differ, or is rejected with the reason. The
picker uses the same data for all fields, so the server must use it too.

### Themes

```javascript
new NepaliDatePicker('#date', {
  theme: 'system',
  themeOptions: {
    brandColor: '#8a1f3c',
    holidayColor: '#a92b1d',
    corners: 'slight',       // 'square', 'round'
    selectedDay: 'box',      // 'pill'
    monthYearStyle: 'boxed', // 'filled', 'plain'
    shadow: 'soft',          // 'strong', 'none'
  },
});
```

A colour that would be hard to read is darkened or lightened until its contrast
is at least 4.5:1. `theme: 'admin'` takes the colour of the Django admin buttons.
The names `purple`, `green`, `orange` and `red` still work as `theme`.

### Custom styling

Sizes and colours are custom properties on `.npd`. Load this after `picker.css`:

```css
.npd {
  --npd-control: 38px; /* height of the field */
  --npd-radius: 0;
}
```

## 📋 Examples

### Enterprise: Disable Past Dates & Weekends

```javascript
const picker = new NepaliDatePicker('#leave-date', {
  mode: 'BS',
  disablePastDates: true,
  disableWeekends: true,
  onChange: (date) => {
    console.log('Selected:', date.format('%Y-%m-%d'));
  }
});
```

### Disable Specific Dates & Days

```javascript
const picker = new NepaliDatePicker('#date-input', {
  mode: 'BS',
  disabledDates: ['2082-01-15', '2082-06-20'],  // Specific dates
  disabledDays: [0, 6],  // Disable Sundays & Saturdays
  onChange: (date) => {
    console.log('Selected:', date.format('%Y-%m-%d'));
  }
});
```

### Holidays with Tooltips

```javascript
const picker = new NepaliDatePicker('#date-input', {
  mode: 'BS',
  disabledDates: ['2082-01-01', '2082-08-10'],
  holidayNames: {
    '2082-01-01': 'New Year',
    '2082-08-10': 'Vijaya Dashami',
  },
  onChange: (date) => {
    console.log('Selected:', date.format('%Y-%m-%d'));
  }
});
```

### With Validation

```javascript
const picker = new NepaliDatePicker('#date-input', {
  mode: 'BS',
  minDate: '2080-01-01',
  maxDate: '2085-12-30',
  onChange: (date) => {
    if (date) {
      console.log('Valid date selected:', date.format('%d %B %Y'));
    }
  }
});
```

### Show Tithi on Hover

```javascript
const picker = new NepaliDatePicker('#date-input', {
  mode: 'BS',
  showTithi: true,
  onChange: (date) => {
    console.log('Selected:', date.format('%Y-%m-%d'));
  }
});
```

### With Custom Format

```javascript
const picker = new NepaliDatePicker('#date-input', {
  mode: 'BS',
  format: '%d/%m/%Y', // DD/MM/YYYY format
  onChange: (date) => {
    console.log('Formatted:', date.format('%d %B %Y'));
  }
});
```

### Nepali Language

```javascript
const picker = new NepaliDatePicker('#date-input', {
  mode: 'BS',
  language: 'np', // Devanagari numerals
  onChange: (date) => {
    console.log('नेपाली मिति:', date.formatUnicode());
  }
});
```

### React Integration

**Note:** Use the `onChange` callback to get the selected date.

```jsx
import { useEffect, useRef } from 'react';
import NepaliDatePicker from '@4mritgiri/npdatetime'; // or './picker.js'
import '@4mritgiri/npdatetime/picker.css'; // or './picker.css'

function DateInput() {
  const inputRef = useRef(null);
  const pickerRef = useRef(null);

  useEffect(() => {
    if (inputRef.current) {
      pickerRef.current = new NepaliDatePicker(inputRef.current, {
        mode: 'BS',
        disablePastDates: true,
        onChange: (date) => {
          console.log('Selected:', date);
        }
      });
    }

    return () => {
      pickerRef.current?.destroy();
    };
  }, []);

  // The picker wraps the input, so the input needs a parent of its own.
  return <div><input ref={inputRef} type="text" placeholder="YYYY-MM-DD" /></div>;
}
```

Components for [Vue, Angular and Svelte](https://4mritgiri.github.io/npdatetime/picker/) are in the documentation. The package
has TypeScript types for every option.

### Vanilla JS (No Build Tools)

If you are not using a bundler (like Webpack or Vite), you can use valid ES Modules directly in the browser:

```html
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <link rel="stylesheet" href="./picker.css">
</head>
<body>
    <input type="text" id="my-date">

    <script type="module">
        import NepaliDatePicker from './picker.js';

        const picker = new NepaliDatePicker('#my-date');
    </script>
</body>
</html>
```
*Keep `picker.js` and `picker.css` together. The `pkg/` folder is needed beside them only for `showTithi`.*

## ⚡ Cleaning up

A picker is removed by itself when its input leaves the page. Call `destroy()` to
remove it while the input stays, for example when a component unmounts:

```javascript
// Clean up on component unmount
picker.destroy();
```

## ⌨️ Keyboard Navigation

- **Enter/Space** - Open picker
- **Escape** - Close picker
- **Arrow Left** - Previous month
- **Arrow Right** - Next month
- **Tab** - Navigate through buttons

## 🌐 Browser Support

- Chrome/Edge (latest)
- Firefox (latest)
- Safari (latest)
- Opera (latest)

**Note:** WebAssembly support required

## 📦 File Structure

```
@4mritgiri/npdatetime/
├── picker.js        # Main library
├── picker.css       # Styles
├── pkg/                  # WASM bindings
│   ├── npdatetime.js
│   ├── npdatetime_bg.wasm
│   └── ...
├── demo/
│   └── index.html        # Demo page
└── README.md
```

## 🔧 Development

### Building from Source

```bash
# Install Rust and wasm-pack
curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh
cargo install wasm-pack

# Build WASM
cd bindings/javascript
wasm-pack build --target web

# Test
npm test
python -m http.server 8000
# Open http://localhost:8000/demo/index.html
```

## 📝 Format Strings

The date picker supports the following format strings:

| Code | Description | Example |
|------|-------------|---------|
| `%Y` | 4-digit year | 2081 |
| `%m` | 2-digit month | 05 |
| `%d` | 2-digit day | 19 |
| `%B` | Full month name | Bhadra |
| `%b` | Short month name | Bha |

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- Built with [npdatetime](https://github.com/4mritGiri/npdatetime)
- Inspired by modern date picker libraries

## 📞 Support

- 🐛 [Report Bug](https://github.com/4mritGiri/npdatetime/issues)
- 💡 [Request Feature](https://github.com/4mritGiri/npdatetime/issues)
- 📧 Email: amritgiri.dev@gmail.com

## 🗺️ Roadmap

- [x] Time picker support
- [x] Date range selection
- [x] NPM package
- [x] CDN hosting
- [x] Enterprise options (disable past dates, weekends, holidays)
- [x] Django admin theme
- [x] Tithi on hover
- [ ] More themes
- [ ] Mobile-optimized touch interactions

---

Made with ❤️ for Nepal
