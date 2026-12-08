"""Synthetic ZIP fixture and content oracle; never reads the tracked deck."""

import io
import sys
import xml.etree.ElementTree as ET
import zipfile
from pathlib import Path

CORE = b'<core><creator>Fictional Author</creator><lastModifiedBy>Fictional Editor</lastModifiedBy><title>Generic title</title></core>'
APP = b'<props><Application>Fictional Exporter</Application><Company>Generic company</Company></props>'
CONTENT = {"ppt/slides/slide1.xml": b"<slide>Synthetic slide</slide>",
           "ppt/notesSlides/notesSlide1.xml": b"<notes>Synthetic notes</notes>"}


def fixture(malformed=False, generic=False):
    result = io.BytesIO()
    with zipfile.ZipFile(result, "w", compression=zipfile.ZIP_DEFLATED) as archive:
        archive.comment = b"Synthetic archive comment"
        core, app = CORE, APP
        if malformed:
            core = core.replace(b"<creator>Fictional Author</creator>", b"")
        if generic:
            core = core.replace(b"Fictional Author", b"forgetfuldrinker").replace(b"Fictional Editor", b"forgetfuldrinker")
            app = app.replace(b"Fictional Exporter", b"@oai/artifact-tool")
        for name, value in {"docProps/core.xml": core, "docProps/app.xml": app, **CONTENT}.items():
            archive.writestr(name, value)
    return result.getvalue()


def verify(target):
    with zipfile.ZipFile(target) as archive:
        assert set(archive.namelist()) == {"docProps/core.xml", "docProps/app.xml", *CONTENT}
        assert archive.comment == b"Synthetic archive comment"
        for member, value in CONTENT.items():
            assert archive.read(member) == value
        core = archive.read("docProps/core.xml")
        app = archive.read("docProps/app.xml")
        assert core == CORE.replace(b"Fictional Author", b"").replace(b"Fictional Editor", b"")
        assert app == APP.replace(b"Fictional Exporter", b"")
        for member, fields in [(core, ("creator", "lastModifiedBy")), (app, ("Application",))]:
            parsed = ET.fromstring(member)
            assert all(not parsed.find(field).text for field in fields)


if __name__ == "__main__":
    try:
        action = sys.argv[1]
        target = Path(sys.argv[2])
        if action == "verify":
            verify(target)
        else:
            target.write_bytes(fixture(malformed=action == "malformed", generic=action == "generic"))
    except Exception:
        print("SYNTHETIC-DECK-FIXTURE-FAILED", file=sys.stderr)
        sys.exit(1)
