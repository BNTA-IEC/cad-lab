"""Compare a Kimi ZIP with a Git revision without extracting or executing it."""

import argparse
import hashlib
import io
from pathlib import Path
import subprocess
import zipfile


ROOT = Path(__file__).resolve().parents[1]


def inventory(archive):
    files = {}
    seen = set()
    with zipfile.ZipFile(archive) as source:
        for entry in source.infolist():
            if entry.is_dir():
                continue
            path = entry.filename
            parts = path.split("/")
            if (parts[0] != "app" or len(parts) < 2 or "\\" in path
                    or any(p.lower() in {"", ".", "..", ".git"} for p in parts)):
                raise ValueError(f"Unexpected export path: {path!r}")
            if path.casefold() in seen:
                raise ValueError(f"Duplicate path: {path!r}")
            seen.add(path.casefold())
            digest = hashlib.sha256()
            with source.open(entry) as data:
                for block in iter(lambda: data.read(65536), b""):
                    digest.update(block)
            files[path] = digest.digest()
    if "app/package.json" not in files:
        raise ValueError("Expected a Kimi export containing app/package.json")
    return files


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("archive", type=Path)
    parser.add_argument("revision", nargs="?", default="HEAD")
    args = parser.parse_args()
    try:
        revision = subprocess.check_output(
            ["git", "rev-parse", "--verify", "--end-of-options", args.revision + "^{commit}"],
            cwd=ROOT, text=True,
        ).strip()
        baseline = subprocess.check_output(
            ["git", "archive", "--format=zip", revision, "--", "app/"], cwd=ROOT
        )
        before = inventory(io.BytesIO(baseline))
        after = inventory(args.archive)
    except (OSError, ValueError, RuntimeError, zipfile.BadZipFile, subprocess.CalledProcessError) as exc:
        parser.error(str(exc))

    print(f"{args.archive.name} vs {args.revision} ({revision[:12]})")
    changed = 0
    for path in sorted(before.keys() | after.keys()):
        if before.get(path) == after.get(path):
            continue
        status = "added" if path not in before else "removed" if path not in after else "modified"
        print(f"  {status:8} {path}")
        changed += 1
    if not changed:
        print(f"Identical. All {len(after)} source files match.")
        return 0
    print(f"{changed} changed path(s). Review before importing.")
    return 1


if __name__ == "__main__":
    raise SystemExit(main())
