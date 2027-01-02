"""Puts the real picker and its playground into the built site, so they never differ from the code."""

import json
import shutil
from pathlib import Path

ROOT = Path(__file__).parent
JS = ROOT / "bindings/javascript"
# The WASM package that is kept in the repository, so the site needs no Rust build.
WASM = ROOT / "bindings/django/npdt/static/npdt/js/pkg"
DESCRIPTION = "Try every setting of the npdatetime Nepali date picker and copy the code for HTML, React, Vue, Django and PHP."

# Planning notes: kept at their addresses, but not offered in search.
NOTES = {"DEVELOPMENT_GUIDE.md", "ROADMAP.md", "IMPLEMENTATION_GUIDE.md", "PROJECT_STRUCTURE.md"}


def on_config(config, **kwargs):
    config.extra["version"] = json.loads((JS / "package.json").read_text(encoding="utf-8"))["version"]
    return config


def on_page_markdown(markdown, page, **kwargs):
    if page.file.src_path in NOTES:
        page.meta["search"] = {"exclude": True}
    return markdown


def on_post_build(config, **kwargs):
    site = Path(config["site_dir"])
    playground = site / "playground"
    package = site / "pkg"
    playground.mkdir(exist_ok=True)
    package.mkdir(exist_ok=True)
    for name in ("picker.js", "picker.css", "package.json"):
        shutil.copyfile(JS / name, site / name)
    for name in ("npdatetime_wasm.js", "npdatetime_wasm_bg.wasm"):
        shutil.copyfile(WASM / name, package / name)
    page = (JS / "demo/playground.html").read_text(encoding="utf-8")
    heading = "<h1>npdatetime playground</h1>"
    assert heading in page
    page = page.replace(heading, '<h1><a href="../">npdatetime</a> playground</h1>')
    page = page.replace("</title>", f'</title>\n<meta name="description" content="{DESCRIPTION}">\n<link rel="icon" href="../assets/favicon.svg">', 1)
    (playground / "index.html").write_text(page, encoding="utf-8")
    for name in ("playground.js", "playground-code.js"):
        shutil.copyfile(JS / "demo" / name, playground / name)


def on_serve(server, config, **kwargs):
    server.watch(str(JS / "demo"))
    server.watch(str(JS / "picker.js"))
    server.watch(str(JS / "picker.css"))
    return server
