"""Install a complete T3 archive against the image's digest-pinned review."""

import hashlib
import json
from pathlib import Path, PurePosixPath
import sys
import tarfile
import tempfile


def require(condition, message):
    if not condition:
        raise SystemExit(f"T3 archive rejected: {message}")


def sha256(path):
    with path.open("rb") as stream:
        return hashlib.file_digest(stream, "sha256").hexdigest()


def install(version, arch, archive, review, destination):
    require(version == review["version"] == "0.1.18" and arch in ("x64", "arm64"), "target")
    # The external filename retains the version. The extracted root no longer does.
    filename = f"t3-{version}-linux-{arch}.tar.gz"
    prefix = f"t3-linux-{arch}"
    spec, = (item for item in review["artifacts"] if item["name"] == filename)
    exception = review["ageException"]
    require(spec["ageEligible"] is False and exception["decision"] == "admit"
            and spec["digest"] in exception["digests"], "release-age review")
    require(archive.stat().st_size == spec["size"] and "sha256:" + sha256(archive) == spec["digest"],
            "size or digest")

    with tarfile.open(archive, "r:gz") as bundle, tempfile.TemporaryDirectory(
        dir=destination.parent
    ) as temporary:
        members = bundle.getmembers()
        require(0 < len(members) == spec["memberCount"] <= 4456, "member count")
        seen = set()
        roots = set()
        files = expanded = 0
        for member in members:
            path = PurePosixPath(member.name)
            require((member.isfile() or member.isdir()) and not member.mode & 0o6002, "type or mode")
            require(path.parts and path.parts[0] == prefix and ".." not in path.parts
                    and str(path) == member.name and path not in seen, "path")
            seen.add(path)
            if len(path.parts) > 1:
                roots.add(path.parts[1])
            if member.isfile():
                files += 1
                expanded += member.size
        require(files == spec["regularFileCount"] and expanded == spec["expandedBytes"], "payload size")
        require(sorted(roots) == spec["roots"], "resources")
        bundle.extractall(temporary, filter="data")
        root = Path(temporary) / prefix
        binary = root / "t3"
        entry = spec["nativeEntrypoint"]
        require(binary.stat().st_size == entry["bytes"] and sha256(binary) == entry["sha256"],
                "entrypoint")
        destination.mkdir()
        root.rename(destination / version)


if __name__ == "__main__":
    version, arch, archive, review, destination = sys.argv[1:]
    install(version, arch, Path(archive), json.loads(Path(review).read_text()), Path(destination))
