"""Import visual assets from an existing theme, then build the online reader."""
import argparse
from hashlib import sha256
import json
from pathlib import Path
import re
import subprocess

root = Path(__file__).resolve().parent
parser = argparse.ArgumentParser()
parser.add_argument("--theme", type=Path, required=True)
theme = parser.parse_args().theme
css = (theme/"library.css").read_text(encoding="utf-8-sig")
js = (theme/"library.js").read_text(encoding="utf-8-sig")
marker = "  const bundledMetrics = "
metrics, _ = json.JSONDecoder().raw_decode(js.split(marker, 1)[1])
images = {}
for uri in re.findall(r'url\("(data:image/(?:jpeg|png);base64,[A-Za-z0-9+/=]+)"\)', css):
    images["art" + sha256(uri.encode()).hexdigest()[:16]] = uri
build = root/"build"
build.mkdir(exist_ok=True)
(build/"theme-assets.json").write_text(json.dumps({"images":images,"bundledMetrics":metrics}), encoding="utf8")
subprocess.run(["powershell.exe","-NoProfile","-File",str(root/"build.ps1")],check=True)
