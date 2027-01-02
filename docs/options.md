---
title: All options of the Nepali date picker
description: Every option of the npdatetime picker with its values, default and Django name.
---

# Picker options

Set only what differs from the default. In Django, `mode` and `language` are arguments of the form field, `NPDT_THEME`
and `NPDT_CALENDAR` are in `settings.py`, and the others go in `widget_kwargs`.

Options that start with `themeOptions.` are one object in JavaScript: `themeOptions: { corners: "round" }`.

The [playground](/npdatetime/playground/) has a control for each of these.

--8<-- "docs/includes/options.md"

## JavaScript only

| Option | What it does |
|---|---|
| `endInput` | The second input of a range: an element or a selector |
| `onChange(value, picker)` | Called when people change the value. `value` is a date object, `{start, end}` for a range, or `null` |
| `onOpen(picker)`, `onClose(picker)` | Called when the calendar opens and closes |
