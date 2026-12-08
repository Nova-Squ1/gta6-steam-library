"""Prepare pinned source inputs. Only contributors building the EXE need this."""
from hashlib import sha256
from pathlib import Path
from urllib.request import urlopen
from zipfile import ZipFile
import json
root=Path(__file__).resolve().parent
build=root/"build"
build.mkdir(exist_ok=True)
for name,url,digest,dest in (
    ("millennium-v3.7.0.zip","https://codeload.github.com/SteamClientHomebrew/Millennium/zip/ec734e11052b3bb0a3027056c26e52cb3d16d350","cffa8ae30fb1d8b6f30342184c224da10a62ce9d4fb20b767421b54c9c6fdb12","source-v3.7.0"),
    ("re2-source.zip","https://codeload.github.com/google/re2/zip/refs/tags/2022-04-01","4874bbffb1fbf3efe3736a911333d25285b9f15a8cfb9a23ba069a1c82ff349b","re2-source")):
    archive=build/name
    if not archive.exists():
        with urlopen(url,timeout=90) as resp: archive.write_bytes(resp.read())
    if sha256(archive.read_bytes()).hexdigest()!=digest:raise ValueError("Checksum mismatch: "+name)
    if not (build/dest).exists():
        with ZipFile(archive) as z: z.extractall(build/dest)

# Fresh checkouts start with presentation assets only.
if not (build/"theme-assets.json").exists():
    projects = ("cnf", "larp-amd", "revictory-rdna3", "darner")
    builds = {project: {mode: dict.fromkeys(("fps", "score", "render", "reports"))
                        for mode in ("on", "off")} for project in projects}
    assets = {"images": {}, "bundledMetrics": {"builds": builds}}
    (build/"theme-assets.json").write_text(json.dumps(assets), encoding="utf8")
if not (build/"grid-assets").exists():
    from PIL import Image, ImageDraw
    folder=build/"grid-assets"
    folder.mkdir()
    for suffix,size in (("p.jpg",(600,900)),(".jpg",(920,430)),("_hero.jpg",(1920,620)),("_icon.png",(128,128)),("_icon.ico",(128,128)),("_logo.png",(256,128))):
        im=Image.new("RGB",size,"#202733")
        draw=ImageDraw.Draw(im)
        draw.text((size[0]/2,size[1]/2),"VI",anchor="mm",fill="#eeeeee",font_size=max(24,min(size)//2))
        im.save(folder/("grid"+suffix))
    (folder/"grid.json").write_text('{"nVersion":1}',encoding="utf8")
