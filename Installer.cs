using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.IO;
using System.Linq;
using System.Reflection;
using System.Security.Cryptography;
using System.Text;
using System.Web.Script.Serialization;
using System.Windows.Forms;
using Microsoft.Win32;

internal static partial class Installer {


    static readonly UTF8Encoding Utf8 = new UTF8Encoding(false, true);
    static readonly JavaScriptSerializer Json = new JavaScriptSerializer { MaxJsonLength = 16000000 };

    static string ui, folder, core, recovery;
    static byte[] Resource(string name) {
        using (var input = Assembly.GetExecutingAssembly().GetManifestResourceStream(name))
        using (var output = new MemoryStream()) { input.CopyTo(output); return output.ToArray(); }
    }
    static void Write(string path, byte[] bytes) {
        string temp = path + "." + Guid.NewGuid().ToString("N") + ".tmp";
        try {
            File.WriteAllBytes(temp, bytes);
            if (File.Exists(path)) File.Replace(temp, path, null);
            else File.Move(temp, path);
        } finally { if (File.Exists(temp)) File.Delete(temp); }
    }
    static string ReadString(BinaryReader r) {
        using (var buf = new MemoryStream()) {
            byte b;
            while ((b = r.ReadByte()) != 0) { if (buf.Length > 65536) throw new InvalidDataException("Invalid shortcut string"); buf.WriteByte(b); }
            return Encoding.UTF8.GetString(buf.ToArray());
        }
    }
    static Dictionary<string,object> ObjectFrom(BinaryReader r, int depth) {
        if (depth > 16) throw new InvalidDataException("Invalid shortcuts.vdf");
        var map = new Dictionary<string,object>(StringComparer.OrdinalIgnoreCase);
        while (true) {
            byte type = r.ReadByte();
            if (type == 8) return map;
            string key = ReadString(r);
            switch(type) {
                case 0: map[key] = ObjectFrom(r, depth + 1); break;
                case 1: map[key] = ReadString(r); break;
                case 2: map[key] = r.ReadUInt32(); break;
                default: throw new InvalidDataException("Unsupported shortcut field: " + type);
            }
        }
    }
    static uint Shortcut(string root, bool allowMissing = false) {
        var ids = new HashSet<uint>();
        foreach (string profile in Directory.GetDirectories(Path.Combine(root, "userdata"))) {
            string path = Path.Combine(profile, @"config\shortcuts.vdf");
            if (!File.Exists(path)) continue;
            using (var reader = new BinaryReader(File.OpenRead(path))) {
                var records = (Dictionary<string,object>)ObjectFrom(reader,0)["shortcuts"];
                foreach (Dictionary<string,object> item in records.Values) {
                    if (String.Equals(Convert.ToString(item["appname"]), "Grand Theft Auto VI", StringComparison.OrdinalIgnoreCase))
                        ids.Add(Convert.ToUInt32(item["appid"]));
                }
            }
        }
        if (allowMissing && ids.Count == 0) return 0;
        if (ids.Count != 1) throw new InvalidDataException("Expected one existing Grand Theft Auto VI shortcut ID; found " + ids.Count);
        return ids.Single();
    }
    static void Preview(string root, bool open) {
        uint shortcutId = Shortcut(root,true);
        uint id = shortcutId == 0 ? 4250563290U : shortcutId;
        string grid = Directory.GetDirectories(Path.Combine(root,"userdata"))
            .Select(p => Path.Combine(p,@"config\grid")).FirstOrDefault(p => File.Exists(Path.Combine(p,id+"p.jpg")));
        Func<string,string> art = suffix => {
            if (grid != null && File.Exists(Path.Combine(grid,id+suffix))) return new Uri(Path.Combine(grid,id+suffix)).AbsoluteUri;
            return "data:image/" + (suffix.EndsWith(".png") ? "png" : "jpeg") + ";base64," + Convert.ToBase64String(Resource("grid"+suffix));
        };
        string html = Utf8.GetString(Resource("preview.html"))
            .Replace("__STEAM_CSS__",new Uri(Path.Combine(ui,@"css\sp.css")).AbsoluteUri)
            .Replace("__HERO__",art("_hero.jpg")).Replace("__LOGO__",art("_logo.png"))
            .Replace("__ID__",id.ToString()).Replace("href=\"__PLAY__\"",shortcutId == 0 ? "aria-disabled=\"true\" title=\"安装后可启动游戏\"" : "href=\"steam://rungameid/" + (((ulong)id<<32) | 0x02000000UL) + "\"")
            .Replace("__THEME_CSS__",Utf8.GetString(Resource("theme.css")))
            .Replace("__SCRIPT__",Utf8.GetString(Resource("theme.js")).Replace("\"/customimages/\" + shortcut + \"p.jpg\"", Json.Serialize(art("p.jpg"))))
            .Replace("__CONTENT__",Utf8.GetString(Resource("theme-assets.json")).Replace("<","\\u003c"));
        string directory = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"GTA6-Library-Prototype","preview",id.ToString());
        Directory.CreateDirectory(directory);
        string path = Path.Combine(directory,"index.html");
        Write(path,Utf8.GetBytes(html));
        Console.WriteLine(path);
        if(open) Process.Start(new ProcessStartInfo(path) { UseShellExecute = true });
    }
    [STAThread]
    static int Main(string[] args) {
        bool interactive = args.Length == 0;
        try {
            string root = Convert.ToString(Registry.GetValue(@"HKEY_CURRENT_USER\Software\Valve\Steam","SteamPath",""));
            var opts = args.ToList();
            if(opts.Count >= 2 && opts[0] == "--root") { root=opts[1]; opts.RemoveRange(0,2); }
            root=Path.GetFullPath(root); ui=Path.Combine(root,"steamui");
            string mm=Path.Combine(root,"millennium");
            core=Path.Combine(mm,@"lib\millennium.dll");
            recovery=Path.Combine(mm,"GTA6-Library-Recovery");
            folder=Path.Combine(mm,@"themes\GTA6-Library-Local");
            if (!File.Exists(Path.Combine(ui,"sp.js"))) throw new IOException("Could not locate Steam UI");
            if (opts.SequenceEqual(new[]{"preview"})) { Preview(root,false); return 0; }
            if (interactive) {
                bool installed = Directory.Exists(recovery);
                string question = installed ? "卸载 GTA VI 库界面？" : "安装 GTA VI 库界面？所需组件已随安装包提供。";
                var answer=MessageBox.Show(question + "\n如果 Steam 正在运行，将正常退出并在完成后重新打开。\n\n是：继续　否：预览　取消：退出","GTA VI 库界面",MessageBoxButtons.YesNoCancel);
                if(answer==DialogResult.Cancel) return 0;
                if(answer==DialogResult.No) { Preview(root,true); return 0; }
                opts.Add(installed ? "uninstall" : "install");
            }
            if(opts.Count == 0) throw new ArgumentException("Expected install / uninstall / identify");
            using(var gate = new System.Threading.Mutex(false, @"Local\GTA6LibraryPrototypeOperation")) {
                try { if (!gate.WaitOne(0)) throw new IOException("Another operation is running"); } catch(System.Threading.AbandonedMutexException) { }
                try {
                    if(opts[0] == "identify") { Console.WriteLine(Shortcut(root)); return 0; }
                    string steamExe = Path.Combine(root,"steam.exe");
                    bool restart=false;
                    LibraryPlan plan=null;
                    if(opts[0]=="install") {
                        string launcher=null;
                        if(opts.Count==3 && opts[1]=="--launcher")launcher=opts[2];
                        else if(opts.Count!=1)throw new ArgumentException("install [--launcher <path>]");
                        plan=PlanEntry(launcher,interactive);
                    }
                    uint id=plan==null?0:plan.Id;
                    try {
                        if (new[]{"install","uninstall"}.Contains(opts[0])) {
                            var active=Process.GetProcessesByName("Steam").Where(p=>String.Equals(p.MainModule.FileName,steamExe,StringComparison.OrdinalIgnoreCase)).ToArray();
                            if(active.Length!=0) {
                                if(!interactive) throw new IOException("请先正常退出 Steam。");
                                if(Convert.ToInt64(Registry.GetValue(@"HKEY_CURRENT_USER\Software\Valve\Steam","RunningAppID",0))!=0)
                                    throw new IOException("游戏正在运行。退出游戏后可再次运行安装包。");
                                Process.Start(new ProcessStartInfo(steamExe,"-shutdown"){UseShellExecute=false});
                                foreach(var p in active) if(!p.WaitForExit(60000)) throw new IOException("Steam 尚未退出，安装已停止。");
                                restart=true;
                            }
                        }
                        switch(opts[0]) {
                            case "install":
                                bool fresh=!Directory.Exists(recovery);
                                Install(id);
                                try { ApplyEntry(plan); } catch { if(fresh)Remove(rollbackInstall:true); throw; }
                                break;
                            case "uninstall": Remove(rollbackInstall:false); break;
                            default: throw new ArgumentException("Unknown command");
                        }
                    } finally {
                        if(restart) Process.Start(new ProcessStartInfo(steamExe,id==0 ? "" : "steam://nav/games/details/"+id){UseShellExecute=true});
                    }
                } finally { gate.ReleaseMutex(); }
            }
            if (interactive) MessageBox.Show("已完成。可以打开 Steam。","GTA VI 本地原型");
            return 0;
        } catch(OperationCanceledException) { return 0; }
        catch(Exception e) {
            Console.Error.WriteLine(e.Message);
            if (interactive) MessageBox.Show(e.Message,"GTA VI 本地原型");
            return 1;
        }
    }
}
