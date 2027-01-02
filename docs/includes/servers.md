### Flask

`app.py`

```py
from flask import Flask, render_template, request

app = Flask(__name__)
PICKER = {
    "mode": "BS",
    "disableFutureDates": True,
}


@app.route("/form", methods=["GET", "POST"])
def form():
    # To check and read it, see Python under "Read the value".
    return render_template("form.html", picker=PICKER, date=request.form.get("date", ""))
```

`templates/form.html`

```html
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@4mritgiri/npdatetime/picker.css">
<script type="module" src="https://cdn.jsdelivr.net/npm/@4mritgiri/npdatetime/picker.js"></script>

<form method="post">
  <label for="date">Date</label>
  <input id="date" name="date" value="{{ date }}" data-npdate
    data-npdate-config='{{ picker | tojson }}'>
  <button>Save</button>
</form>
```

### Laravel

`resources/views/form.blade.php`

```html
@php
$picker = [
    'mode' => 'BS',
    'disableFutureDates' => true,
];
@endphp
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@4mritgiri/npdatetime/picker.css">
<script type="module" src="https://cdn.jsdelivr.net/npm/@4mritgiri/npdatetime/picker.js"></script>

<form method="post">
    @csrf
    <label for="date">Date</label>
    <input id="date" name="date" value="{{ old('date') }}" data-npdate
      data-npdate-config="{{ json_encode($picker) }}">
    @error('date') <p>{{ $message }}</p> @enderror
    <button>Save</button>
</form>
```

`routes/web.php`

```php
<?php

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

Route::view('/form', 'form');
Route::post('/form', function (Request $request) {
    // Text the picker refused starts with "? ", so this rule refuses it too.
    $data = $request->validate(['date' => ['required', 'regex:/^\d{4}-\d{2}-\d{2}$/']]);

    return $data['date'];
});
```

### Spring with Thymeleaf

`src/main/resources/templates/form.html`

```html
<!DOCTYPE html>
<html xmlns:th="http://www.thymeleaf.org">
<head>
  <title>Form</title>
  <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@4mritgiri/npdatetime/picker.css">
  <script type="module" src="https://cdn.jsdelivr.net/npm/@4mritgiri/npdatetime/picker.js"></script>
</head>
<body>
<form method="post" th:action="@{/form}">
  <label for="date">Date</label>
  <input id="date" name="date" th:value="${date}" data-npdate
    data-npdate-config='{"mode":"BS","disableFutureDates":true}'>
  <button>Save</button>
</form>
</body>
</html>
```

`FormController.java`

```java
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestParam;

@Controller
class FormController {
    @GetMapping("/form")
    String show() {
        return "form";
    }

    @PostMapping("/form")
    String save(@RequestParam("date") String date, Model model) {
        // To check and read it, see Java under "Read the value".
        model.addAttribute("date", date);
        return "form";
    }
}
```

### ASP.NET with Razor Pages

`Pages/Form.cshtml`

```html
@page
@model FormModel

<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@@4mritgiri/npdatetime/picker.css">
<script type="module" src="https://cdn.jsdelivr.net/npm/@@4mritgiri/npdatetime/picker.js"></script>

<form method="post">
    <label for="date">Date</label>
    <input id="date" name="date" value="@Model.Date" data-npdate
      data-npdate-config='{"mode":"BS","disableFutureDates":true}'>
    <button>Save</button>
</form>
```

`Pages/Form.cshtml.cs`

```csharp
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.RazorPages;

public class FormModel : PageModel
{
    [BindProperty]
    public string? Date { get; set; }

    public IActionResult OnPost()
    {
        // To check and read it, see C# under "Read the value".
        return Page();
    }
}
```
