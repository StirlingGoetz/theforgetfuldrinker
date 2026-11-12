#!/usr/bin/env python3
"""Minimal uiautomator-dump reader for the adb-driven device arms (Maestro-free).

Reads a hierarchy XML captured with `uiautomator dump` and reports either the tap
point of the first matching node or how many DISTINCT rows match. Matching is
exact on already-trimmed text / content-desc values by default (`--contains`
switches to substring), so copy keys with apostrophes or trailing punctuation
need no shell escaping. React Native renders a Pressable host carrying a
content-desc AND its child Text node, so duplicate matches are collapsed to one
row by quantized centre — an "exactly one row" assertion cannot be fooled by
node multiplication. `--min-width` rejects narrow look-alikes (a full-width
sheet row vs. a chip that happens to share the word).

Usage:
  ui-node.py center <dump.xml> <label> [--contains] [--ignore-case] [--min-width N] [--anchor top-left]
  ui-node.py count  <dump.xml> <label> [--contains] [--ignore-case] [--min-width N]

Output: `center` prints "x y"; `count` prints the row count.
Exit:   0 = result on stdout; 1 = nothing matched; 2 = the dump is unreadable.
"""

from __future__ import annotations

import re
import sys
import xml.etree.ElementTree as ET

BOUNDS = re.compile(r"\[(-?\d+),(-?\d+)\]\[(-?\d+),(-?\d+)\]")
ROW_QUANTUM = 40
EDGE_INSET = 24


def usage(message: str) -> "NoReturn":  # type: ignore[name-defined]
    print(f"ui-node: {message}", file=sys.stderr)
    sys.exit(2)


def parse_options(argv: list[str]) -> tuple[bool, bool, int, str]:
    contains = False
    ignore_case = False
    min_width = 0
    anchor = "center"
    index = 0
    while index < len(argv):
        option = argv[index]
        if option == "--contains":
            contains = True
            index += 1
        elif option == "--ignore-case":
            ignore_case = True
            index += 1
        elif option == "--min-width":
            if index + 1 >= len(argv):
                usage("--min-width needs a value")
            try:
                min_width = int(argv[index + 1])
            except ValueError:
                usage("--min-width needs an integer")
            index += 2
        elif option == "--anchor":
            if index + 1 >= len(argv):
                usage("--anchor needs a value")
            anchor = argv[index + 1]
            if anchor not in {"center", "top-left"}:
                usage("--anchor accepts center or top-left")
            index += 2
        else:
            usage(f"unknown option {option}")
    return contains, ignore_case, min_width, anchor


def main(argv: list[str]) -> int:
    if len(argv) < 3:
        usage("usage: ui-node.py <center|count> <dump.xml> <label> [options]")
    command, dump_path, label = argv[0], argv[1], argv[2]
    if command not in {"center", "count"}:
        usage(f"unknown command {command}")
    contains, ignore_case, min_width, anchor = parse_options(argv[3:])

    try:
        root = ET.parse(dump_path).getroot()
    except Exception as error:  # noqa: BLE001 - any parse failure is the same signal
        print(f"ui-node: unreadable dump {dump_path}: {error}", file=sys.stderr)
        return 2

    needle = label.casefold() if ignore_case else label
    rows: list[tuple[int, int, int, int]] = []
    seen: set[tuple[int, int]] = set()
    for node in root.iter("node"):
        text = (node.get("text") or "").strip()
        desc = (node.get("content-desc") or "").strip()
        if ignore_case:
            text, desc = text.casefold(), desc.casefold()
        if contains:
            hit = (needle in text) or (needle in desc)
        else:
            hit = (text == needle) or (desc == needle)
        if not hit:
            continue
        match = BOUNDS.match(node.get("bounds") or "")
        if not match:
            continue
        x1, y1, x2, y2 = (int(value) for value in match.groups())
        if (x2 - x1) < min_width:
            continue
        key = ((x1 + x2) // 2 // ROW_QUANTUM, (y1 + y2) // 2 // ROW_QUANTUM)
        if key in seen:
            continue
        seen.add(key)
        rows.append((x1, y1, x2, y2))

    if not rows:
        return 1
    if command == "count":
        print(len(rows))
        return 0

    x1, y1, x2, y2 = rows[0]
    if anchor == "top-left":
        print(f"{x1 + EDGE_INSET} {y1 + EDGE_INSET}")
    else:
        print(f"{(x1 + x2) // 2} {(y1 + y2) // 2}")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
