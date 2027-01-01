"""Validate the numeric BMAD 7 story join from the pinned Git tree, offline."""
import re
import subprocess
import sys
import tomllib

import yaml


def git(*args):
    return subprocess.check_output(["git", *args], timeout=5)


def blob(revision, path):
    if not git("ls-tree", revision, "--", path).startswith((b"100644 blob ", b"100755 blob ")):
        raise ValueError("expected tracked file")
    ref = f"{revision}:{path}"
    if int(git("cat-file", "-s", ref)) > 4 * 1024 * 1024:
        raise ValueError("oversized ticket record")
    return git("cat-file", "blob", ref).decode("utf-8-sig")


def frontmatter(text):
    parts = re.split(r"^---[ \t]*\r?$", text, maxsplit=2, flags=re.MULTILINE)
    if len(parts) == 1 or parts[0]:
        return {}
    if len(parts) != 3:
        raise ValueError("unterminated frontmatter")
    node = yaml.compose(parts[1], Loader=yaml.BaseLoader)
    if not isinstance(node, yaml.MappingNode):
        raise ValueError("expected plan fields")
    fields = {}
    for key, value in node.value:
        if not isinstance(key, yaml.ScalarNode) or key.value in fields or key.value == "<<":
            raise ValueError("ambiguous field")
        fields[key.value] = value.value if isinstance(value, yaml.ScalarNode) else None
    return fields


def matches(revision, story, record):
    root = "_bmad-output/initiative-forgetfuldrinker/tickets"
    epic_id, ticket_id = map(int, story.split("."))
    epics = tomllib.loads(blob(revision, f"{root}/tickets.toml"))["epic"]
    epic, = (e for e in epics if e["id"] == epic_id)
    slug = epic["slug"]
    if type(epic["id"]) is not int or not re.fullmatch(r"epic-[a-z0-9-]+", slug):
        return False
    folder = f"{root}/{slug}/tickets/"
    if sum(e["slug"] == slug for e in epics) != 1 or not record.startswith(folder):
        return False
    entries = tomllib.loads(blob(revision, folder + "tickets.toml"))["entry"]
    row, = (e for e in entries if e["id"] == ticket_id)
    if type(row["id"]) is not int or row["type"] != "story":
        return False
    prefix = f"{epic_id}-{ticket_id}-"
    if "v6_key" in row and not row["v6_key"].startswith(prefix):
        return False
    plans = []
    for name in git("ls-tree", "-z", "--name-only", revision, "--", folder).decode().split("\0"):
        if not name.endswith(".md"):
            continue
        fields = frontmatter(blob(revision, name))
        if fields.get("type") in ("story", "bug", "spike"):
            continue
        ticket = fields.get("ticket") or ""
        if ticket.isdecimal() and int(ticket) == ticket_id:
            plans.append((name, fields.get("status")))
    return plans == [(record, "done")]


if __name__ == "__main__":
    sys.exit(0 if matches(*sys.argv[1:]) else 1)
