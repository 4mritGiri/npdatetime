"""Corrected BS month lengths from ``settings.NPDT_CALENDAR``.

An organisation that maintains the calendar itself, a bank for example, can put
its years over the built-in ones. The Rust library checks them and uses them for
every conversion of the process, and the widgets hand them to the browser.
"""

import json
import logging
import time
from hashlib import sha256
from pathlib import Path
from urllib.parse import urlsplit
from urllib.request import Request, urlopen

import npdatetime
from django.conf import settings
from django.core.cache import cache
from django.utils.module_loading import import_string

from .holidays import _holidays

logger = logging.getLogger(__name__)

URL_TIMEOUT = 5  # seconds
RETRY_AFTER = 300  # seconds to leave an address alone after it failed
MAX_BYTES = 1_000_000
CHECK_EVERY = 60  # seconds between two looks at a file or an address

_next_check = 0.0
_used = None  # the data in use


def _is_url(source):
    return isinstance(source, str) and urlsplit(source).scheme in ("http", "https")


def _download(url):
    request = Request(
        url, headers={"Accept": "application/json", "User-Agent": "django-npdt"}
    )
    with urlopen(request, timeout=URL_TIMEOUT) as response:
        body = response.read(MAX_BYTES + 1)
    if len(body) > MAX_BYTES:
        raise ValueError("the answer is too large for calendar data")
    data = json.loads(body)
    npdatetime.check_calendar(data)
    return data


def _from_url(url):
    """The data at ``url``, asked for once a day. The last good copy is used while it cannot be had."""
    key = f"npdt-calendar-{sha256(url.encode()).hexdigest()[:32]}"
    copy = cache.get(key)
    max_age = getattr(settings, "NPDT_CALENDAR_TTL", 86400)
    if copy and 0 <= time.time() - copy["at"] < max_age:
        return copy["data"]
    if not cache.add(
        f"{key}-wait", True, RETRY_AFTER
    ):  # it failed, or another process is asking
        return copy["data"] if copy else None
    try:
        data = _download(url)
    except Exception:
        logger.exception("Calendar data could not be used: %s", urlsplit(url).hostname)
        return copy["data"] if copy else None
    cache.set(key, {"at": time.time(), "data": data}, None)
    cache.delete(f"{key}-wait")
    return data


def _is_function(source):
    if not isinstance(source, str):
        return callable(source)
    text = source.strip()
    return (
        bool(text)
        and not _is_url(text)
        and text[0] not in "{["
        and not text.endswith(".json")
    )


def load(source):
    """Calendar data from data, a JSON text, a JSON file, an address, or a function that returns any of these.

    None means that there is nothing to use (yet).
    """
    if _is_function(source):
        return load(import_string(source)() if isinstance(source, str) else source())
    if isinstance(source, Path):
        return json.loads(source.read_text(encoding="utf-8"))
    if not isinstance(source, str):
        return source or None
    source = source.strip()
    if _is_url(source):
        return _from_url(source)
    if source.endswith(".json"):
        return load(Path(source))
    return json.loads(source) if source else None


def check(source):
    """The years that ``source`` would change, or an error (ValueError, OSError) that says what is wrong.

    For a settings form: an address is asked now, and nothing is put to use.
    """
    if _is_url(source):
        return npdatetime.check_calendar(_download(source))
    data = load(source)
    return npdatetime.check_calendar(data) if data else {}


def sync(**kwargs):
    """Use the data that ``NPDT_CALENDAR`` gives now. On any error the calendar stays as it was.

    Runs at start-up and before a request. Call it yourself at the start of a
    background task when ``NPDT_CALENDAR`` is a function.
    """
    global _next_check, _used
    source = getattr(settings, "NPDT_CALENDAR", None)
    if source is None and _used is None:
        return
    if not _is_function(
        source
    ):  # a function is asked every time: it knows when its answer changed
        if time.monotonic() < _next_check:
            return
        _next_check = time.monotonic() + CHECK_EVERY
    try:
        data = load(source)
        if data == _used:
            return
        if data is None:
            npdatetime.reset_calendar()
        else:
            changed = npdatetime.set_calendar(data)
            logger.info(
                "BS calendar corrected for: %s",
                ", ".join(map(str, changed)) or "no year",
            )
        _used = data
        _holidays.cache_clear()
    except Exception:
        logger.exception(
            "NPDT_CALENDAR could not be used; the calendar stays as it was"
        )
