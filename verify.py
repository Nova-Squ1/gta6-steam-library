"""Exercise the installer, online archive and real renderer in a disposable local library."""
import functools
import hashlib
import base64
import shutil
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import json
from playwright.sync_api import sync_playwright
from pathlib import Path
from zipfile import ZipFile
import struct
import subprocess
import tempfile
import threading

root = Path(__file__).resolve().parent
exe = root / "out/GTA6-Library.exe"
fake_id = 3987654321

class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *_):
        pass

def run(args, success=True):
    p = subprocess.run(args, capture_output=True)
    if (p.returncode == 0) != success:
        raise RuntimeError((p.stdout + p.stderr).decode(errors="replace")[:1500])
    return p.stdout

def hashfile(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()

with tempfile.TemporaryDirectory(prefix="gta6-library-test-") as tmp:
    space = Path(tmp)
    # Simulate the user copying only the downloaded executable to another folder.
    exe = Path(shutil.copyfile(exe, space/"GTA6-Library.exe"))
    ui = space / "steamui"
    ui.mkdir()
    entry = ui / "sp.js"
    entry.write_bytes(b"console.info('local library fixture');")
    original = hashfile(entry)
    core = space/"millennium/lib/millennium.dll"
    assert not core.parent.parent.exists()
    config = space / "userdata/1/config"
    config.mkdir(parents=True)
    (config / "shortcuts.vdf").write_bytes(b"\x00shortcuts\x00\x000\x00\x02appid\x00" + struct.pack("<I",fake_id)
        + b"\x01AppName\x00Grand Theft Auto VI\x00\x08\x08\x08")
    command = [exe,"--root",space]
    assert run(command+["identify"]).strip() == str(fake_id).encode()
    run(command+["install"])
    installed = hashfile(core)
    run(command+["install"])
    assert hashfile(core) == installed and hashfile(entry) == original
    archive = root/"build/millennium-v3.7.0-windows-x86_64.zip"
    with ZipFile(archive) as upstream:
        for name in ("wsock32.dll","millennium/lib/millennium.hhx64.dll","millennium/bin/millennium.crashhandler64.exe"):
            assert (space/name).read_bytes()==upstream.read(name)
    assert not (space/"millennium/bin/millennium.luavm64.exe").exists()
    theme = space/"millennium/themes/GTA6-Library-Local"
    source = (theme/"library.js").read_text(encoding="utf8")
    encoded = source.split('const encodedContent = "',1)[1].split('"',1)[0]
    assert set(json.loads(base64.b64decode(encoded))) == {"images","bundledMetrics"}
    folder = ui / str(fake_id)
    folder.mkdir()
    (folder/"index.html").write_text('''<!doctype html><meta charset="utf-8"><title>Local test</title>
    <main><div class="OhSdLYuggDtBcWjYP0j_9"><div class="_1TGl52GwsFQg3CXUYvThP-">Grand Theft Auto VI 的部分详细信息无法提供。</div></div></main>
    <script>
    window.MILLENNIUM_API={ffi:(plugin,name)=>{if(plugin!=="core" || name!=="Core_GetBackendConfig")throw Error("Unexpected binding "+[plugin,name]);
      return async()=>({general:{injectCSS:true,injectJavascript:true}})}, Millennium:{AddWindowCreateHook(){}}};
    window.g_PopupManager={GetPopups:()=>[{window,title:"Steam"}]};
    window.MILLENNIUM_BACKEND_IPC={postMessage(){}};
    </script><script src="/candidate-core.js"></script>
    <script>window.addEventListener("load",()=>{const timer=setInterval(()=>{
      const tabs=[...document.querySelectorAll('[role=tab]')]; if(!tabs.length || !document.querySelector(".cnf-story-link"))return;
      clearInterval(timer);let count=0; try {
        if(tabs.map(t=>t.textContent).join("|")!=="新闻|Larp|LarpAMD|ReVictory|Darner")throw Error("tabs");
        const covers = new Set();
        for(const [i,t] of tabs.entries()){t.click();
          if(document.querySelectorAll(".cnf-portwatch").length!==(i?1:0))throw Error("metrics");
          for(const link of document.querySelectorAll(".cnf-story-link")){link.click();
            const d=document.querySelector("dialog[open]");
            if(!d.querySelector('[lang=zh-CN]').textContent.trim()||!d.querySelector('[lang=en]').textContent.trim())throw Error("article");
            const art=link.querySelector(".cnf-art");
            if(i===0 && art) {
              const name=Array.from(art.classList).find(c=>c.startsWith("cnf-art-"));
              if(!name || !d.querySelector(".cnf-reader-banner").classList.contains(name))throw Error("news banner");
              covers.add(name);
            }
            d.close();count++;
          }
          if(i===0 && document.querySelectorAll(".cnf-art").length>1 && covers.size<2)throw Error("repeated news artwork");
        }
        document.title="Verified "+count+" articles";
      }catch(e){document.title="Failed "+e.message}
    },75)});</script>''',encoding="utf8")
    compiled = next((root/"build/source-v3.7.0").glob("Millennium-*/src/typescript/.frontend.bin")).read_bytes()
    assert compiled in core.read_bytes(), "DLL does not contain the tested frontend"
    (ui/"candidate-core.js").write_bytes(compiled)
    server = ThreadingHTTPServer(("127.0.0.1",0),functools.partial(Quiet,directory=str(ui)))
    threading.Thread(target=server.serve_forever,daemon=True).start()
    try:
        with sync_playwright() as driver:
            browser = driver.chromium.launch()
            page = browser.new_page()
            def assets(route):
                name=route.request.url.rsplit("/",1)[-1]
                assert name in ("library.css","library.js")
                route.fulfill(body=(theme/name).read_bytes(),content_type="text/css" if name.endswith(".css") else "text/javascript",
                              headers={"Access-Control-Allow-Origin":"*"})
            page.route("https://millennium.host/v1/themes/GTA6-Library-Local/*",assets)
            page.on("pageerror", lambda err: print("Renderer:",err))
            url = f"http://127.0.0.1:{server.server_port}/{fake_id}/"
            gitee = "https://gitee.com/api/v5/repos/**"
            page.route(gitee, lambda route:route.abort())
            page.goto(url)
            page.get_by_text("新闻加载失败", exact=False).wait_for(timeout=15000)
            assert page.locator(".cnf-story-link").count() == 0
            page.unroute(gitee)
            page.reload()
            page.wait_for_function("document.title !== 'Local test'", timeout=90000)
            expected = page.evaluate("""() => {
                const slot = Object.keys(localStorage).find(k=>k.startsWith('gta6-archive-v2:'));
                const envelope = JSON.parse(atob(JSON.parse(localStorage[slot]).catalog));
                return JSON.parse(atob(envelope.payload)).count;
            }""")
            assert expected > 0 and page.title() == f"Verified {expected} articles", page.title()
            page.route(gitee, lambda route:route.abort())
            page.reload()
            page.wait_for_function("document.title !== 'Local test'", timeout=15000)
            assert page.title() == f"Verified {expected} articles"
            print("Verified online download and offline reading of",expected,"bilingual articles")
            browser.close()
    finally:
        server.shutdown()
        server.server_close()
    run(command+["uninstall"])
    assert hashfile(entry) == original and not (space/"millennium").exists() and not (space/"wsock32.dll").exists()
    foreign=space/"wsock32.dll"
    foreign.write_bytes(b"existing unrelated file")
    run(command+["install"],False)
    assert foreign.read_bytes()==b"existing unrelated file" and not (space/"millennium").exists()
    foreign.unlink()
    shortcut_file=config/"shortcuts.vdf"
    other=shortcut_file.read_bytes().replace(b"Grand Theft Auto VI",b"Another Game")
    shortcut_file.write_bytes(other)
    launcher=space/"Launch Game.cmd"
    launcher.write_text("@echo off\n",encoding="ascii")
    grid=config/"grid"
    grid.mkdir()
    old_cover=grid/"4250563290p.jpg"
    old_cover.write_bytes(b"existing custom art")
    run(command+["install","--launcher",launcher])
    assert run(command+["identify"]).strip()==b"4250563290"
    assert old_cover.read_bytes()==b"existing custom art" and (grid/"4250563290_hero.jpg").stat().st_size>1000
    assert b"Another Game" in shortcut_file.read_bytes() and str(launcher).encode() in shortcut_file.read_bytes()
    run(command+["install"])
    run(command+["uninstall"])
    assert shortcut_file.read_bytes()==other and list(grid.iterdir())==[old_cover]
    # New Steam account without any VDF: create and then restore the absent state.
    shortcut_file.unlink()
    run(command+["install","--launcher",launcher])
    assert run(command+["identify"]).strip()==b"4250563290"
    run(command+["uninstall"])
    assert not shortcut_file.exists() and old_cover.exists()
    shortcut_file.write_bytes(other.replace(b"Another Game",b"Grand Theft Auto VI"))
    with ZipFile(archive) as upstream:
        upstream.extractall(space)
        baseline = {e.filename:hashfile(space/e.filename) for e in upstream.infolist() if not e.is_dir()}
    run(command+["install"])
    assert hashfile(core)==installed
    run(command+["uninstall"])
    assert not core.exists() and not (space/"wsock32.dll").exists()
    saved, = (space/"millennium").glob("GTA6-Library-Backup-*")
    assert hashfile(saved/"millennium.dll") == baseline["millennium/lib/millennium.dll"]
    assert hashfile(saved/"wsock32.dll") == baseline["wsock32.dll"]
    for name,digest in baseline.items():
        if name not in ("wsock32.dll", "millennium/lib/millennium.dll"):
            assert hashfile(space/name) == digest
    print("Verified offline single EXE, missing VDF and new shortcuts, launcher arguments, existing art and other library entries, 3 runtime components, 5 online news tabs, empty first launch and verified cache, uninstall with existing Millennium left inactive.")
