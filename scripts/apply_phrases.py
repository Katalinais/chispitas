#!/usr/bin/env python3
"""Copy the favorite lines from phrases.txt into js/data.js (favoriteLine of each camp).

Also updates lines that were already set: the number at the start of each
phrases.txt line is the camp number.

Usage:  python3 scripts/apply_phrases.py
"""
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
PLACEHOLDER = re.compile(r"\[Frase \d+ de tu cuaderno\]")

phrases = {}
for line in (ROOT / "phrases.txt").read_text(encoding="utf-8").splitlines():
    if line.startswith("#") or line.count("|") < 2:
        continue
    num, _, text = line.split("|", 2)
    # Strip surrounding quotes (the page adds its own); "" counts as empty
    text = text.strip().strip('"“”').strip()
    if num.strip().isdigit() and text:
        phrases[int(num)] = text

path = ROOT / "js" / "data.js"
data = path.read_text(encoding="utf-8")
start = data.index("const SONGS = [")
end = data.index("const BONUS_SONGS")
body = data[start:end]

added, changed = 0, []


def replace(match):
    global added
    camp = int(match.group(1))
    block = match.group(0)
    if camp not in phrases:
        return block
    field = re.search(r'favoriteLine: ("(?:[^"\\]|\\.)*"),', block)
    current = json.loads(field.group(1))
    if current == phrases[camp]:
        return block
    if PLACEHOLDER.fullmatch(current):
        added += 1
    else:
        changed.append(camp)
    new = "favoriteLine: " + json.dumps(phrases[camp], ensure_ascii=False) + ","
    return block[:field.start()] + new + block[field.end():]


body = re.sub(r"// ---- Camp (\d+) ----.*?\n  \}", replace, body, flags=re.S)
path.write_text(data[:start] + body + data[end:], encoding="utf-8")

print(f"Done: {added} new and {len(changed)} updated lines in js/data.js")
if changed:
    print("Lines changed for camps", ", ".join(map(str, changed)),
          "→ their startSeconds/endSeconds/lineTimes may need re-syncing.")
