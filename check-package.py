"""Reject private build paths in the executable and compressed or encoded assets."""
import base64
import json
import os
from pathlib import Path
import sys
from zipfile import ZipFile

exe = Path(sys.argv[1])
project = Path(__file__).absolute().parent
build = project / "build"
locations = {str(project), str(project.resolve()), str(Path.home()),
             "Users/" + Path.home().name}
locations.update(os.environ[name] for name in ("USERPROFILE", "COMPUTERNAME") if os.environ.get(name))
patterns = {value.replace("\\", sep).replace("/", sep).lower().encode(encoding)
            for value in locations for sep in ("/", "\\")
            for encoding in ("utf-8", "utf-16le", "utf-16be")}

def inspect(name, data):
    folded = data.lower()
    if any(pattern in folded for pattern in patterns):
        raise ValueError(f"Private build location found in {name}")

inspect(exe.name, exe.read_bytes())
with ZipFile(build / "runtime-parts.zip") as parts:
    for name in parts.namelist():
        inspect(name, parts.read(name))

visuals = json.loads((build / "theme-assets.json").read_bytes())
if set(visuals) != {"images", "bundledMetrics"}:
    raise ValueError("Unexpected bundled theme data")
for name, uri in visuals["images"].items():
    inspect(name, base64.b64decode(uri.split(",", 1)[1], validate=True))
