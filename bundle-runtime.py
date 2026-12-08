"""Build the offline runtime payload from the upstream release tested with our core."""
from hashlib import sha256
from pathlib import Path
from urllib.request import urlopen
from zipfile import ZipFile, ZIP_DEFLATED

build = Path(__file__).resolve().parent / "build"
archive = build / "millennium-v3.7.0-windows-x86_64.zip"
if not archive.exists():
    url = "https://github.com/SteamClientHomebrew/Millennium/releases/download/v3.7.0/" + archive.name
    with urlopen(url, timeout=60) as response:
        data = response.read()
else:
    data = archive.read_bytes()
if sha256(data).hexdigest() != "d85efc841fa92780823cc9c58d2041667d440e86a61857a231f9af329c04c31c":
    raise SystemExit("Unexpected upstream Windows release checksum")
if not archive.exists():
    archive.write_bytes(data)

with ZipFile(archive) as source, ZipFile(build / "runtime-parts.zip", "w", ZIP_DEFLATED) as parts:
    for entry in source.infolist():
        if entry.is_dir() or entry.filename in ("millennium/lib/millennium.dll", "millennium/bin/millennium.luavm64.exe"):
            continue
        parts.writestr(entry.filename, source.read(entry))
