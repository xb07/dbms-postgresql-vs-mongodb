"""Verify original supplied benchmark bytes after extracting both archives."""
from hashlib import sha256
import json
from pathlib import Path

root = Path(__file__).resolve().parent
manifest = json.loads((root / "MANIFEST_ORIGINAL.json").read_text(encoding="utf-8"))
missing, different = [], []
for item in manifest["files"]:
    path = root / item["path"]
    if not path.is_file():
        missing.append(item["path"])
    elif sha256(path.read_bytes()).hexdigest() != item["sha256"]:
        different.append(item["path"])
print(f"Original files: {manifest['source_file_count']}")
print(f"Missing: {len(missing)}; changed: {len(different)}")
for name in missing:
    print("MISSING", name)
for name in different:
    print("CHANGED", name)
raise SystemExit(bool(missing or different))
