from pathlib import Path
import base64
import json
root=Path(__file__).resolve().parent
build=root/"build"
build.mkdir(exist_ok=True)
src=root/"theme"
js=(src/"library.js").read_text(encoding="utf8")
icon = (build / "grid-assets" / "grid_icon.png").read_bytes()
js = js.replace("__GTA6_READER_ICON__", "data:image/png;base64," + base64.b64encode(icon).decode("ascii"))
config=json.loads((root/"distribution.json").read_text(encoding="utf8"))
assets=json.loads((build/"theme-assets.json").read_text(encoding="utf8"))
if set(assets) != {"images","bundledMetrics"}:
    raise ValueError("Theme resources may contain only images and metrics")
feed=(src/"vendor/ed25519.js").read_text(encoding="utf8")+"\n"+(src/"feed.js").read_text(encoding="utf8")+(src/"feed-mount.js").read_text(encoding="utf8").replace("__DISTRIBUTION__",json.dumps(config))
js=js.replace("  scan(document.documentElement);","  scan(document.documentElement);\n"+feed)
module=js.replace("  const scriptUrl = document.currentScript.src;\n","").replace("Number(document.currentScript.dataset.appid)","__GTA6_SHORTCUT__")
start=module.index("  const inline = ")
stop=module.index("  for (const [key, uri]",start)
module=module[:start]+'''  const encodedContent = "__GTA6_CONTENT__";
  const content = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(encodedContent), c=>c.charCodeAt(0))));
'''+module[stop:]
(build/"theme.js").write_text(js,encoding="utf8")
(build/"library.mjs").write_text(module.replace("[GTA6 standalone]","[GTA6 local __GTA6_INSTALL_ID__]"),encoding="utf8")
(build/"theme.css").write_bytes((src/"library.css").read_bytes())
