"""Puts the real picker and its playground into the built site, so they never differ from the code."""

import json
import re
import shutil
from datetime import date
from pathlib import Path

ROOT = Path(__file__).parent
JS = ROOT / "bindings/javascript"
# The WASM package that is kept in the repository, so the site needs no Rust build.
WASM = ROOT / "bindings/django/npdt/static/npdt/js/pkg"

# Planning notes: kept at their addresses, but not offered in search.
NOTES = {"DEVELOPMENT_GUIDE.md", "ROADMAP.md", "IMPLEMENTATION_GUIDE.md", "PROJECT_STRUCTURE.md"}


def between(text, start, end):
    assert start in text and end in text, f"{start!r} or {end!r} is missing in playground.html"
    return text.split(start, 1)[1].split(end, 1)[0]


def playground():
    """The page and the styles of demo/playground.html, for overrides/playground.html."""
    demo = (JS / "demo/playground.html").read_text(encoding="utf-8")
    body = between(demo, "<!-- page -->", "<!-- end of page -->")
    # The website has a <header>, a <main> and a light or dark switch already.
    body = re.sub(r"<(/?)main\b", r"<\1div", body.replace("<main>", '<main class="work">'))
    body = body.replace('<header class="top">', '<div class="top">', 1).replace("</header>", "</div>", 1)
    body = re.sub(r'\s*<button[^>]*id="page-theme".*?</button>', "", body)
    body = body.replace("npdatetime playground</h1>", "Playground</h1>")
    css = between(demo, "See mkdocs_hooks.py. */", "</style>")
    return {"body": body, "css": re.sub(r"^(\s*)main\{", r"\1.work{", css, flags=re.M)}


def on_config(config, **kwargs):
    config.extra["release"] = json.loads((JS / "package.json").read_text(encoding="utf-8"))["version"]
    config.extra["playground"] = playground()
    return config


def on_page_markdown(markdown, page, **kwargs):
    if page.file.src_path in NOTES:
        page.meta["search"] = {"exclude": True}
    return markdown


def on_page_content(html, page, **kwargs):
    return timeline(html) if page.file.src_path == "changelog.md" else html


def timeline(html):
    """Each release of the changelog in a section, with its date apart and a badge for the kind of change."""
    head, *releases = re.split(r"(?=<h2\b)", html)
    out = [head, '<div class="np-releases">']
    for release in releases:
        title, body = release.split("</h2>", 1)
        title = re.sub(r"[\[\]]", "", title)
        found = re.search(r" - (\d{4}-\d\d-\d\d)", title)
        when = ""
        if found:
            title = title.replace(found[0], "", 1)
            day = date.fromisoformat(found[1])
            when = f'<time datetime="{day}"><b>{day.day}</b> <span>{day:%b} {day.year}</span></time>'
        kinds = re.split(r"(?=<h3\b)", body)
        body = kinds[0]
        for part in kinds[1:]:
            heading, rest = part.split("</h3>", 1)
            kind = re.search(r">\s*(?:\W+\s*)?(Added|Changed|Fixed|Removed|Security|Deprecated)\b:?\s*", heading)
            if kind:
                name = kind[1]
                heading = heading.replace(kind[0], f'><span class="np-badge">{name}</span> ', 1)
                body += f'<div class="np-change" data-kind="{name}">{heading}</h3>{rest}</div>'
            else:
                body += f'<div class="np-change" data-kind="Other">{part}</div>'
        out.append(f'<section class="np-release"><header>{when}{title}</h2></header><div class="np-changes">{body}</div></section>')
    return "".join([*out, "</div>"])


def on_post_build(config, **kwargs):
    site = Path(config["site_dir"])
    package = site / "pkg"
    package.mkdir(exist_ok=True)
    for name in ("picker.js", "picker.css", "package.json"):
        shutil.copyfile(JS / name, site / name)
    for name in ("npdatetime_wasm.js", "npdatetime_wasm_bg.wasm"):
        shutil.copyfile(WASM / name, package / name)
    for name in ("playground.js", "playground-code.js"):
        shutil.copyfile(JS / "demo" / name, site / "playground" / name)


def on_serve(server, config, **kwargs):
    server.watch(str(JS / "demo"))
    server.watch(str(JS / "picker.js"))
    server.watch(str(JS / "picker.css"))
    return server
