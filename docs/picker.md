---
title: Nepali date picker for HTML, React, Vue, Angular and Svelte
description: Add the npdatetime date picker to any page. Single dates, ranges, fiscal periods, limits, typed dates, events and themes.
---

# Date picker

A field for one date, a date range or a fiscal period, in BS, AD or both. People can type or click. It is plain
JavaScript with no dependencies, and has TypeScript types.

[Try the settings in the playground](/npdatetime/playground/){ .md-button }

--8<-- "docs/includes/future.md"

## HTML

```html
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@4mritgiri/npdatetime/picker.css">
<script type="module" src="https://cdn.jsdelivr.net/npm/@4mritgiri/npdatetime/picker.js"></script>

<label for="date">Date</label>
<input id="date" name="date" data-npdate
  data-npdate-config='{"mode": "BS", "disableFutureDates": true}'>
```

Every input with `data-npdate` gets a picker, also inputs added to the page later. In production, put a version in
the address: `@4mritgiri/npdatetime@0.3.0`.

To host the files yourself, keep `picker.js`, `picker.css` and the `pkg` folder together. The folder is used for the
tithi and for your own calendar data.

## JavaScript

```bash
npm install @4mritgiri/npdatetime
```

```javascript
import NepaliDatePicker from "@4mritgiri/npdatetime";
import "@4mritgiri/npdatetime/picker.css";

const picker = new NepaliDatePicker("#date", {
  mode: "BS",
  onChange(value, picker) {
    console.log(picker.input.value); // "2083-09-16", or "" when it was cleared
  },
});
```

## React

```jsx
"use client"; // for Next.js

import { useEffect, useLayoutEffect, useRef } from "react";
import NepaliDatePicker from "@4mritgiri/npdatetime";
import "@4mritgiri/npdatetime/picker.css";

export function DateField({ name, defaultValue = "", onChange }) {
  const input = useRef(null);
  const latest = useRef(onChange);
  useEffect(() => {
    latest.current = onChange;
  });

  useLayoutEffect(() => {
    const element = input.current;
    const picker = new NepaliDatePicker(element, {
      mode: "BS",
      onChange: () => latest.current?.(element.value),
    });
    return () => picker.destroy();
  }, []);

  // The picker wraps the input, so the input needs a parent of its own.
  return (
    <div>
      <input ref={input} name={name} defaultValue={defaultValue} aria-label="Date" />
    </div>
  );
}
```

## Vue

```vue
<script setup>
import { onBeforeUnmount, onMounted, ref, watch } from "vue";
import NepaliDatePicker from "@4mritgiri/npdatetime";
import "@4mritgiri/npdatetime/picker.css";

const model = defineModel({ type: String, default: "" });
const input = ref(null);
let picker;

onMounted(() => {
  const element = input.value;
  element.value = model.value;
  picker = new NepaliDatePicker(element, {
    mode: "BS",
    onChange: () => (model.value = element.value),
  });
});
watch(model, (value) => {
  if (input.value.value !== value) picker.setValue(value);
});
onBeforeUnmount(() => picker.destroy());
</script>

<template>
  <div><input ref="input" aria-label="Date"></div>
</template>
```

## Angular

A form control for reactive forms and `ngModel`. It also works with server-side rendering.

--8<-- "docs/includes/angular.md"

!!! note "With `showTithi` or your own calendar"
    Angular does not copy the WebAssembly file of a package by itself. Add this to `assets` in `angular.json`:
    `{ "glob": "*.wasm", "input": "node_modules/@4mritgiri/npdatetime/pkg" }`

## Svelte

For Svelte 5 and SvelteKit, with `bind:value`.

--8<-- "docs/includes/svelte.md"

## Pages written by a server

Here the picker needs no build step. The options are JSON in `data-npdate-config`, and the value is in the form as usual.
There is a page for [Django](django.md) and for [PHP and Symfony](php.md).

--8<-- "docs/includes/servers.md"

## What the form sends

The original input keeps its name and always holds the same plain text, whatever the screen shows.

| Field | Value |
|---|---|
| One date | `2083-09-16` in BS mode, `2026-12-31` in AD mode |
| With `includeTime` | `2083-09-16 10:30` |
| Range or period, two inputs | One date in each |
| Range or period, one input | `2083-09-01 to 2083-09-16` |
| Text that was refused | `? 2083-08-30`, so the server can show it again with the reason |

!!! warning "Inputs named `_bs`"
    An input whose name, id or class contains `_bs` or `-bs`, such as `date_bs`, sends BS whatever `mode` says.
    Set `data-mode="AD"` on the input to change that.

## Ranges and fiscal periods

```html
<div data-npdate-range>
  <input name="start_date" aria-label="Period" data-npdate data-npdate-config='{"kind": "range"}'>
  <input name="end_date" aria-label="End date" data-npdate-end>
</div>
```

`"kind": "period"` offers fiscal months, quarters and the whole year, from Shrawan to Ashadh.

## Limits

```javascript
new NepaliDatePicker("#value-date", {
  disableFutureDates: true,
  closedPeriods: [{ to: "BS:2083-08-29", message: "Books are closed for this period" }],
});
```

Write `BS:` or `AD:` before a date to say which calendar it is in. Without it, the date is read in the calendar of `mode`.
All limits are in [Picker options](options.md#allowed-dates).

## What people can type

`17 poush 2083`, `१७ पुस २०८३`, `Jan 1 2027`, `2083/09/17`, `20830917`, `today`, `भोलि`, `+90`, `+3m`, `17`.

A date that does not exist is refused with the reason, never moved to another day. When a number could be BS or AD,
the field says which one it used and offers the other. [See how your text is read](/npdatetime/playground/#typing).

## Methods and events

| Method | |
|---|---|
| `open()`, `close()` | Open or close the calendar |
| `setValue("2083-09-16")` | Set the value, in the calendar of `mode`. `onChange` is not called |
| `selectToday()`, `clear()` | As the buttons do |
| `destroy()` | Remove the picker and put the input back |
| `NepaliDatePicker.instances.get(input)` | The picker of an input |

The input sends `input` and `change` as usual, `npd:ready` when the picker is attached, and `npd:disabled-date` with
`detail.date` and `detail.reason` when a date is refused.

## Colours and sizes

```javascript
new NepaliDatePicker("#date", {
  theme: "system",
  themeOptions: { brandColor: "#8a1f3c", corners: "round", monthYearStyle: "filled" },
});
```

A colour that would be hard to read is adjusted until its contrast is at least 4.5:1. `theme: "auto"`, the default,
follows `data-theme` or `data-bs-theme` on the `<html>` element. Sizes are CSS properties:

```css
.npd { --npd-control: 38px; }
```

## Keyboard

| Keys | |
|---|---|
| ++down++ in the field | Open the calendar |
| ++enter++ in the field | Accept the text. Again to send the form |
| Arrows, ++home++, ++end++ | Move by day, week, and to the ends of the week |
| ++page-up++, ++page-down++ | Move by month, with ++shift++ by year |
| ++enter++ or ++space++ | Choose |
| ++esc++ | Close |
