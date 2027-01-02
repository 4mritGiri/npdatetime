---
title: Nepali dates in PHP and Symfony
description: Use the npdatetime date picker in PHP, and build the PHP extension and Symfony bundle for BS and AD conversion.
---

# PHP and Symfony

--8<-- "docs/includes/future.md"

The PHP extension cannot load your own calendar yet, so update it every year. The picker can: see
`NepaliDatePicker.useCalendar`.

## Date picker

The picker needs nothing on the server. This works in plain PHP and any framework. For Laravel there is
a [form with validation](picker.md#laravel):

```php
<?php $picker = ['mode' => 'BS', 'disableFutureDates' => true]; ?>
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@4mritgiri/npdatetime/picker.css">
<script type="module" src="https://cdn.jsdelivr.net/npm/@4mritgiri/npdatetime/picker.js"></script>

<label for="date">Date</label>
<input id="date" name="date" data-npdate
  data-npdate-config="<?= htmlspecialchars(json_encode($picker, JSON_THROW_ON_ERROR)) ?>">
```

If you only store AD dates, leave `mode` out. PHP then receives a normal `YYYY-MM-DD` date and you need no extension.

## Conversion in PHP

For PHP 8.0 to 8.3 on Linux and Mac, download the file for your version from the
[latest release](https://github.com/4mritGiri/npdatetime/releases/latest), such as `npdatetime_php-php8.3-linux-x86_64.so`. Save it as
`npdatetime_php.so` in PHP's `extension_dir` and add `extension=npdatetime_php` to `php.ini`. These are for PHP without thread
safety, the usual kind.

Or build it from the repository. You need Rust, and PHP 8 with its development files. It is not on Packagist.

```bash
git clone https://github.com/4mritGiri/npdatetime
cd npdatetime/bindings/php
cargo build --release
# copy target/release/libnpdatetime_php.so to PHP's extension_dir as npdatetime_php.so,
# and add extension=npdatetime_php to php.ini
```

```php
<?php
$date = new NepaliDate(2083, 9, 16);
$date->to_gregorian();                         // [2026, 12, 31]
$date->format('%d %B %Y');                     // 16 Poush 2083
echo NepaliDate::from_gregorian(2026, 12, 31); // 2083-09-16
```

## Symfony

With the extension installed, add the bundle from your copy of the repository:

```bash
composer config repositories.npdatetime path ./npdatetime/bindings/symfony
composer require "4mritgiri/npdatetime-bundle:*@dev"
```

Then inject `Npdatetime\Bundle\Service\NepaliDateService`:

```php
$date = $this->dates->fromDateTime(new \DateTimeImmutable('2026-12-31'));
$this->dates->format($date, '%d %B %Y');   // 16 Poush 2083
$this->dates->toDateTime($date);           // a DateTime
```
