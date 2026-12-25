#!/usr/bin/env python3
"""Checks that every import in src/ names a file that exists and that index.html preloads every module.
With --fix, updates the preload list."""

import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent
PRELOADS = re.compile(r'(?: *<link rel="modulepreload" href="[^"]*" />\n)+')

modules = sorted((ROOT / "src").rglob("*.js"))
problems = [
    f"{module.relative_to(ROOT)}: no such file {source}"
    for module in modules
    for source in re.findall(
        r'^import (?:\{[^}]*\} from )?"([^"]*)";', module.read_text(), re.MULTILINE
    )
    if not (module.parent / source).is_file()
]

index = ROOT / "index.html"
page = index.read_text()
preloads = "".join(
    f'    <link rel="modulepreload" href="{module.relative_to(ROOT)}" />\n'
    for module in modules
    if module != ROOT / "src/app.js"
)
updated, found = PRELOADS.subn(preloads, page, count=1)
if not found:
    problems.append("index.html: no preload list")
elif updated != page:
    if "--fix" in sys.argv:
        index.write_text(updated)
    else:
        problems.append("index.html: preload list out of date; run ./check.py --fix")

print("\n".join(problems) or f"{len(modules)} modules checked")
sys.exit(bool(problems))
