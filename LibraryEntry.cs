using Microsoft.Win32;
using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Windows.Forms;

internal static partial class Installer {
    const string GameName="Grand Theft Auto VI";
    static readonly string[] GridSuffix={"p.jpg",".jpg","_hero.jpg","_icon.ico","_icon.png","_logo.png",".json"};
    internal sealed class LibraryPlan {
        public uint Profile {get;set;}
        public uint Id {get;set;}
        public bool CreateEntry {get;set;}
        public bool NewVdf {get;set;}
        public bool NewGrid {get;set;}
        public string Exe {get;set;}
        public string Options {get;set;}
        public string StartDir {get;set;}
        public string[] Art {get;set;}
    }
    sealed class Slot {
        public Dictionary<string,object> Fields;
        public int Begin,End,Index;
        public uint Id {get{return Convert.ToUInt32(Fields["appid"]);}}
        public bool IsGame {get{return String.Equals(Convert.ToString(Fields["AppName"]),GameName,StringComparison.OrdinalIgnoreCase);}}
    }
    static string ProfileConfig(LibraryPlan p) {return Path.Combine(SteamRoot,"userdata",p.Profile.ToString(),"config");}
    static byte[] Vdf(string path) {return File.Exists(path)? File.ReadAllBytes(path):Utf8.GetBytes("\0shortcuts\0\b\b");}
    static List<Slot> Slots(byte[] bytes) {
        var result=new List<Slot>();
        using(var stream=new MemoryStream(bytes))
        using(var reader=new BinaryReader(stream)) {
            if(reader.ReadByte()!=0 || ReadString(reader)!="shortcuts")throw new InvalidDataException("Steam 快捷方式格式异常");
            while(true) {
                int pos=(int)stream.Position;
                var type=reader.ReadByte();
                if(type==8)break;
                int index;
                if(type!=0 || !Int32.TryParse(ReadString(reader),out index))throw new InvalidDataException("Invalid shortcut record");
                var fields=ObjectFrom(reader,1);
                result.Add(new Slot{Fields=fields,Begin=pos,End=(int)stream.Position,Index=index});
            }
            if(reader.ReadByte()!=8 || stream.Position!=stream.Length)throw new InvalidDataException("Invalid shortcut footer");
        }
        return result;
    }
    static LibraryPlan PlanEntry(string launcher,bool interactive) {
        var profiles=Directory.GetDirectories(Path.Combine(SteamRoot,"userdata")).Select(Path.GetFileName)
            .Where(s=>{uint n;return UInt32.TryParse(s,out n)&&n!=0;}).ToArray();
        string active=Convert.ToString(Registry.GetValue(@"HKEY_CURRENT_USER\Software\Valve\Steam\ActiveProcess","ActiveUser",0));
        string profile=profiles.Contains(active)?active:profiles.Length==1?profiles[0]:null;
        if(profile==null)throw new IOException("请先在 Steam 登录目标账号，打开库页面，再运行安装包。");
        var p=new LibraryPlan{Profile=UInt32.Parse(profile)};
        string config=ProfileConfig(p), path=Path.Combine(config,"shortcuts.vdf"), grid=Path.Combine(config,"grid");
        var slots=Slots(Vdf(path));
        var games=slots.Where(s=>s.IsGame).ToArray();
        if(games.Length>1)throw new IOException("该 Steam 账号有多个同名 GTA VI 快捷方式，请只保留一个。");
        if(games.Length==1) p.Id=games[0].Id;
        else {
            if(String.IsNullOrEmpty(launcher) && interactive) {
                using(var picker=new OpenFileDialog()) {
                    picker.Title="选择 GTA VI 启动程序（Larp 用户可选 series-x.cmd）";
                    picker.Filter="启动程序 (*.exe;*.cmd;*.bat)|*.exe;*.cmd;*.bat";
                    if(picker.ShowDialog()!=DialogResult.OK)throw new OperationCanceledException();
                    launcher=picker.FileName;
                }
            }
            if(String.IsNullOrWhiteSpace(launcher)||!File.Exists(launcher))throw new IOException("首次添加库条目时请选择本机的游戏启动程序。");
            launcher=Path.GetFullPath(launcher);
            string ext=Path.GetExtension(launcher).ToLowerInvariant();
            if(ext!=".exe" && ext!=".cmd" && ext!=".bat")throw new IOException("请选择 EXE、CMD 或 BAT 启动文件。");
            if(ext!=".exe" && launcher.Contains("%"))throw new IOException("批处理启动文件路径不能含有 %。");
            p.Exe="\""+(ext==".exe"?launcher:Path.Combine(Environment.SystemDirectory,"cmd.exe"))+"\"";
            p.Options=ext==".exe"?"":"/d /v:off /s /c \"\""+launcher+"\"\"";
            p.StartDir="\""+Path.GetDirectoryName(launcher)+"\"";
            p.Id=4250563290U;
            while(slots.Any(s=>s.Id==p.Id))p.Id--;
            p.CreateEntry=true; p.NewVdf=!File.Exists(path);
        }
        p.NewGrid=!Directory.Exists(grid);
        p.Art=GridSuffix.Where(s=>!File.Exists(Path.Combine(grid,p.Id+s))).ToArray();
        return p;
    }
    static void Tag(BinaryWriter w,byte type,string key) {w.Write(type); w.Write(Utf8.GetBytes(key)); w.Write((byte)0);}
    static void Str(BinaryWriter w,string key,string value) {Tag(w,1,key);w.Write(Utf8.GetBytes(value));w.Write((byte)0);}
    static void Num(BinaryWriter w,string key,uint value) {Tag(w,2,key);w.Write(value);}
    static void AddEntry(LibraryPlan p,string path) {
        byte[] bytes=Vdf(path);
        var slots=Slots(bytes);
        if(slots.Any(s=>s.Id==p.Id)) {
            if(slots.Any(s=>MatchesPlan(s,p)))return;
            throw new IOException("Steam 库中的快捷方式 ID 已被占用。");
        }
        int index=slots.Select(s=>s.Index).DefaultIfEmpty(-1).Max()+1;
        using(var buffer=new MemoryStream())
        using(var w=new BinaryWriter(buffer)) {
            w.Write(bytes,0,bytes.Length-2);
            Tag(w,0,index.ToString()); Num(w,"appid",p.Id);
            Str(w,"AppName",GameName); Str(w,"Exe",p.Exe); Str(w,"StartDir",p.StartDir);
            Str(w,"icon",Path.Combine(ProfileConfig(p),"grid",p.Id+"_icon.ico"));
            Str(w,"ShortcutPath",""); Str(w,"LaunchOptions",p.Options);
            Num(w,"IsHidden",0); Num(w,"AllowDesktopConfig",1); Num(w,"AllowOverlay",1);
            Num(w,"OpenVR",0); Num(w,"Devkit",0); Num(w,"LastPlayTime",0);
            Tag(w,0,"tags"); w.Write((byte)8); w.Write((byte)8); w.Write(bytes,bytes.Length-2,2);
            Write(path,buffer.ToArray());
        }
    }
    static bool MatchesPlan(Slot s,LibraryPlan p) {
        return s.Id==p.Id && s.IsGame && Convert.ToString(s.Fields["Exe"])==p.Exe &&
            Convert.ToString(s.Fields["LaunchOptions"])==p.Options;
    }
    static void ApplyEntry(LibraryPlan plan) {
        string record=Path.Combine(recovery,"entry.json");
        if(File.Exists(record))plan=Json.Deserialize<LibraryPlan>(File.ReadAllText(record));
        else Write(record,Utf8.GetBytes(Json.Serialize(plan)));
        string config=ProfileConfig(plan),grid=Path.Combine(config,"grid");
        Directory.CreateDirectory(grid);
        foreach(string suffix in plan.Art) {
            if(!GridSuffix.Contains(suffix))throw new InvalidDataException("Unknown artwork");
            string target=Path.Combine(grid,plan.Id+suffix);
            if(!File.Exists(target))PutNew(target,Resource("grid"+suffix),recovery);
        }
        if(plan.CreateEntry)AddEntry(plan,Path.Combine(config,"shortcuts.vdf"));
    }
    static void RemoveEntry() {
        string record=Path.Combine(recovery,"entry.json");
        if(!File.Exists(record))return;
        var p=Json.Deserialize<LibraryPlan>(File.ReadAllText(record));
        string config=ProfileConfig(p),grid=Path.Combine(config,"grid"),path=Path.Combine(config,"shortcuts.vdf");
        if(p.CreateEntry && File.Exists(path)) {
            byte[] bytes=Vdf(path); var slots=Slots(bytes);
            var entry=slots.SingleOrDefault(s=>MatchesPlan(s,p));
            if(entry!=null) {
                if(p.NewVdf && slots.Count==1)File.Delete(path);
                else Write(path,bytes.Take(entry.Begin).Concat(bytes.Skip(entry.End)).ToArray());
            }
        }
        foreach(string suffix in p.Art) {
            if(!GridSuffix.Contains(suffix))continue;
            string target=Path.Combine(grid,p.Id+suffix);
            if(File.Exists(target) && Digest(File.ReadAllBytes(target))==Digest(Resource("grid"+suffix)))File.Delete(target);
        }
        if(p.NewGrid && Directory.Exists(grid) && !Directory.EnumerateFileSystemEntries(grid).Any())Directory.Delete(grid);
        File.Delete(record);
    }
}
