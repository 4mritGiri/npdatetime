"""Puts the real picker into the built site, so it never differs from the code, and lays out the changelog."""

import json
import re
import shutil
from datetime import date
from pathlib import Path

ROOT = Path(__file__).parents[1]
JS = ROOT / "bindings/javascript"
# The WASM package that is kept in the repository, so the site needs no Rust build.
WASM = ROOT / "bindings/django/npdt/static/npdt/js/pkg"

# Planning notes: kept at their addresses, but not offered in search.
NOTES = {
    "DEVELOPMENT_GUIDE.md",
    "ROADMAP.md",
    "IMPLEMENTATION_GUIDE.md",
    "PROJECT_STRUCTURE.md",
}


def on_config(config, **kwargs):
    config.extra["release"] = json.loads(
        (JS / "package.json").read_text(encoding="utf-8")
    )["version"]
    return config


def on_page_markdown(markdown, page, **kwargs):
    if page.file.src_path in NOTES:
        page.meta["search"] = {"exclude": True}
    return markdown


def on_page_content(html, page, **kwargs):
    html = re.sub(
        r'<div class="(?:language-([\w+-]+) )?highlight">(<pre>.*?</pre>)</div>',
        window,
        html,
        flags=re.S,
    )
    return timeline(html) if page.file.src_path == "changelog.md" else html


LANGUAGES = {
    "bash": "Terminal",
    "c": "C",
    "csharp": "C#",
    "css": "CSS",
    "dart": "Dart",
    "django": "Django template",
    "go": "Go",
    "html": "HTML",
    "java": "Java",
    "javascript": "JavaScript",
    "json": "JSON",
    "jsx": "JSX",
    "kotlin": "Kotlin",
    "markdown": "Markdown",
    "php": "PHP",
    "python": "Python",
    "rust": "Rust",
    "toml": "TOML",
    "typescript": "TypeScript",
    "vue": "Vue",
    "xml": "XML",
    "yaml": "YAML",
}
FILE = re.compile(r'<span class="c1">(?:#|//) ([\w/.-]+\.\w{2,5})</span>\n')


def window(found):
    """Code in a window with a Copy button, as codeWindow() in docs/assets/code.js."""
    name = LANGUAGES.get(found[1], "")
    code = found[2].replace("<pre>", '<pre tabindex="0">', 1)
    # A file name in a comment on the first line becomes the name of the window.
    files = list(FILE.finditer(code))
    if len(files) == 1 and not re.sub(r"<[^>]*>", "", code[: files[0].start()]).strip():
        name = files[0][1]
        code = code[: files[0].start()] + code[files[0].end() :]
    top = f'<div class="np-window-top" data-search-exclude><span>{name}</span><button type="button" class="np-copy">Copy</button></div>'
    return f'<div class="np-window highlight">{top}{code}</div>'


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
            kind = re.search(
                r">\s*(?:\W+\s*)?(Added|Changed|Fixed|Removed|Security|Deprecated)\b:?\s*",
                heading,
            )
            if kind:
                name = kind[1]
                heading = heading.replace(
                    kind[0], f'><span class="np-badge">{name}</span> ', 1
                )
                body += f'<div class="np-change" data-kind="{name}">{heading}</h3>{rest}</div>'
            else:
                body += f'<div class="np-change" data-kind="Other">{part}</div>'
        out.append(
            f'<section class="np-release"><header>{when}{title}</h2></header><div class="np-changes">{body}</div></section>'
        )
    return "".join([*out, "</div>"])


def on_post_build(config, **kwargs):
    site = Path(config["site_dir"])
    package = site / "pkg"
    package.mkdir(exist_ok=True)
    for name in ("picker.js", "picker.css", "package.json"):
        shutil.copyfile(JS / name, site / name)
    for name in ("npdatetime_wasm.js", "npdatetime_wasm_bg.wasm"):
        shutil.copyfile(WASM / name, package / name)


def on_serve(server, config, **kwargs):
    server.watch(str(JS / "picker.js"))
    server.watch(str(JS / "picker.css"))
    return server
