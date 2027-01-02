---
title: Get started with npdatetime
description: Add a Nepali date picker to a web page, or convert BS and AD dates in Django, Python, JavaScript, Java, C#, Go, Dart, Rust and PHP.
---

# Get started

Choose what you work with. Each example is complete.

--8<-- "docs/includes/future.md"

=== "HTML"

    ```html
    <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@4mritgiri/npdatetime/picker.css">
    <script type="module" src="https://cdn.jsdelivr.net/npm/@4mritgiri/npdatetime/picker.js"></script>

    <label for="date">Date</label>
    <input id="date" name="date" data-npdate data-npdate-config='{"mode": "BS"}'>
    ```

    The form sends `date=2083-09-16`. More in [Date picker](picker.md).

=== "React, Vue, Angular, Svelte"

    ```bash
    npm install @4mritgiri/npdatetime
    ```

    Then copy the component for [React](picker.md#react), [Vue](picker.md#vue), [Angular](picker.md#angular) or
    [Svelte](picker.md#svelte).

=== "Django"

    ```bash
    pip install django-npdt
    ```

    ```python
    # settings.py
    INSTALLED_APPS += ["npdt"]
    ```

    ```python
    # forms.py
    from django import forms
    from npdt.forms import NepaliDateField


    class LeaveForm(forms.Form):
        start = NepaliDateField(mode="BS", widget_kwargs={"disable_past_dates": True})
    ```

    Put `{{ form.media }}` in the template. More in [Django](django.md).

=== "Python"

    ```bash
    pip install npdatetime
    ```

    ```python
    from npdatetime import NepaliDate

    date = NepaliDate(2083, 9, 16)
    print(date.to_gregorian())                       # (2026, 12, 31)
    print(NepaliDate.from_gregorian(2026, 12, 31))   # 2083-09-16
    ```

    More in [Python](python.md).

=== "Rust"

    ```bash
    cargo add npdatetime
    ```

    ```rust
    use npdatetime::prelude::*;

    fn main() -> Result<()> {
        let date = NepaliDate::new(2083, 9, 16)?;
        println!("{:?}", date.to_gregorian()?); // (2026, 12, 31)
        Ok(())
    }
    ```

    More in [Rust](rust.md).

=== "Java"

    Build the package once from the repository, see [Java and Kotlin](java.md).

    ```java
    import java.time.LocalDate;
    import npdatetime.NepaliDate;

    NepaliDate date = NepaliDate.of(2083, 9, 16);
    date.toLocalDate();                              // 2026-12-31
    NepaliDate.from(LocalDate.of(2026, 12, 31));     // 2083-09-16
    ```

    C#, Go, Dart and C are in [Other languages](languages.md).

## Decide which calendar you store

Do this before you build the form, because it is hard to change later.

| Store | When |
|---|---|
| **AD** | Almost always. Databases can sort, compare and index real dates, and AD never depends on a BS calendar table. Show BS on the screen. |
| **BS text** | When the BS date itself is the legal fact, such as a date copied from a citizenship certificate. |

The picker follows this: `mode` is the calendar of the value your server receives, and people can still
read and type in both. Without `mode` the server receives AD and the field shows BS first.

## Always check on the server

Limits in the browser help people, but they can be bypassed. `NepaliDateField` in Django checks the same limits
again. Elsewhere, parse the value and compare it yourself. Text the picker refused arrives with `? ` in front,
so it can never be mistaken for a date.

## Next

- Try every setting in the [playground](/npdatetime/playground/) and copy the code.
- Read how [accurate](accuracy.md) the calendar is, and what to do about future years.
