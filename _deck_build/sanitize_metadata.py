"""Clear unclassified deck attribution without rebuilding presentation content."""

import io
import re
import sys
import xml.etree.ElementTree as ET
import zipfile
from pathlib import Path

# Proven by this generator's product name and imported exporter, respectively.
GENERIC = {"forgetfuldrinker", "@oai/artifact-tool"}
FIELDS = {"docProps/core.xml": ("creator", "lastModifiedBy"),
          "docProps/app.xml": ("Application",)}


def sanitize(data):
    """Clear attribution while preserving every other uncompressed member byte."""
    with zipfile.ZipFile(io.BytesIO(data)) as archive:
        infos = archive.infolist()
        if len({i.filename for i in infos}) != len(infos):
            raise ValueError("DECK-ZIP-MEMBERS")
        replacements = {}
        for member, fields in FIELDS.items():
            original = archive.read(member)
            updated = original
            root = ET.fromstring(original)
            for field in fields:
                nodes = [n for n in root.iter() if n.tag.split("}")[-1] == field]
                if len(nodes) != 1:
                    raise ValueError("DECK-METADATA-SHAPE")
                if (nodes[0].text or "") not in GENERIC and nodes[0].text:
                    tag = rb"(?:[A-Za-z_][\w.-]*:)?" + field.encode()
                    pattern = rb"(<" + tag + rb"\b[^>]*>).*?(</" + tag + rb"\s*>)"
                    updated, count = re.subn(pattern, rb"\1\2", updated, flags=re.S)
                    if count != 1:
                        raise ValueError("DECK-METADATA-SPAN")
            if updated != original:
                replacements[member] = updated
        if not replacements:
            return data
        output = io.BytesIO()
        with zipfile.ZipFile(output, "w") as final:
            final.comment = archive.comment
            for info in infos:
                value = replacements.get(info.filename)
                if value is None:
                    value = archive.read(info)
                final.writestr(info, value)
        return output.getvalue()


if __name__ == "__main__":
    try:
        verify_only = sys.argv[1] == "--verify"
        target = Path(sys.argv[2] if verify_only else sys.argv[1])
        original = target.read_bytes()
        result = sanitize(original)
        if verify_only and result != original:
            raise ValueError("DECK-METADATA-VERIFY")
        if not verify_only and result != original:
            target.write_bytes(result)
        if target.read_bytes() != result:
            raise ValueError("DECK-METADATA-WRITE")
        print("deck-metadata: complete")
    except Exception:
        print("DECK-METADATA-FAILED", file=sys.stderr)
        sys.exit(1)
