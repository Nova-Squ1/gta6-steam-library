using System;
using System.Diagnostics;
using System.IO;
using System.IO.Compression;
using System.Collections.Generic;
using System.Linq;
using System.Security.Cryptography;

internal static partial class Installer {
    static readonly string[] ThemeFiles = { "library.css", "library.js", "Millennium-LICENSE.txt", "owner.txt" };
    const string CleanInstall = "absent";
    static string SteamRoot { get { return Path.GetDirectoryName(ui); } }
    static Dictionary<string,byte[]> RuntimeParts() {
        var parts = new Dictionary<string,byte[]>(StringComparer.OrdinalIgnoreCase);
        using(var stream = new MemoryStream(Resource("runtime-parts.zip")))
        using(var zip = new ZipArchive(stream,ZipArchiveMode.Read)) {
            foreach(var file in zip.Entries) {
                string name=file.FullName.Replace('/','\\');
                using(var src=file.Open())
                using(var dst=new MemoryStream()) { src.CopyTo(dst); parts.Add(name,dst.ToArray()); }
            }
        }
        return parts;
    }
    static string Destination(string relative) {
        string dest=Path.GetFullPath(Path.Combine(SteamRoot,relative));
        if(!dest.StartsWith(SteamRoot+Path.DirectorySeparatorChar,StringComparison.OrdinalIgnoreCase))
            throw new IOException("Invalid package path");
        return dest;
    }
    static void PutNew(string destination,byte[] bytes,string staging) {
        string temp=Path.Combine(staging,Guid.NewGuid().ToString("N")+".tmp");
        try {
            File.WriteAllBytes(temp,bytes);
            File.Move(temp,destination);
        } finally { if(File.Exists(temp)) File.Delete(temp); }
    }
    static string Digest(byte[] bytes) {
        using (var hash=SHA256.Create()) return BitConverter.ToString(hash.ComputeHash(bytes)).Replace("-","");
    }
    static string[] ReadReceipt() {
        var record=File.ReadAllLines(Path.Combine(recovery,"receipt.txt"));
        uint id; Guid token;
        if(record.Length!=4 || !uint.TryParse(record[0],out id) || !Guid.TryParseExact(record[1],"N",out token))
            throw new InvalidDataException("Invalid local install receipt");
        return record;
    }
    static byte[] Module(string[] record, byte[] content) {
        string module=Utf8.GetString(Resource("library.mjs")).Replace("__GTA6_SHORTCUT__",record[0])
            .Replace("__GTA6_INSTALL_ID__",record[1]).Replace("__GTA6_CONTENT__",Convert.ToBase64String(content));
        return Utf8.GetBytes(module);
    }
    static void ClearOwnedTheme(string path, string token) {
        if (!Directory.Exists(path)) return;
        if (File.ReadAllText(Path.Combine(path,"owner.txt"))!=token) throw new IOException("Unexpected theme owner, kept " + path);
        foreach(string name in ThemeFiles) File.Delete(Path.Combine(path,name));
        if(!Directory.EnumerateFileSystemEntries(path).Any()) Directory.Delete(path);
    }
    static void Install(uint id) {
        var parts=RuntimeParts();
        if (Directory.Exists(recovery)) {
            var prior=ReadReceipt();
            if (prior[0]==id.ToString() && File.Exists(core) && Digest(File.ReadAllBytes(core))==prior[3]
                && ThemeFiles.All(n=>File.Exists(Path.Combine(folder,n))) && parts.All(p=>File.Exists(Destination(p.Key)) && Digest(File.ReadAllBytes(Destination(p.Key)))==Digest(p.Value))) {
                if (prior[3] != Digest(Resource("core.dll")) ||
                    !File.ReadAllBytes(Path.Combine(folder,"library.js")).SequenceEqual(Module(prior,Resource("theme-assets.json"))))
                    throw new IOException("请先用安装器卸载旧版库界面，然后再次运行以安装新版。");
                Console.WriteLine("Already installed for " + id); return;
            }
            throw new IOException("Restore the previous installation before installing again.");
        }
        bool hasCore=File.Exists(core);
        if (hasCore && FileVersionInfo.GetVersionInfo(core).ProductVersion!="v3.7.0")
            throw new IOException("检测到其他版本的 Millennium。为保留已有安装，已停止。");
        if (Directory.Exists(folder)) throw new IOException("Theme destination is already in use.");
        foreach(var p in parts) {
            string dest=Destination(p.Key);
            if(Directory.Exists(dest) || (File.Exists(dest) && Digest(File.ReadAllBytes(dest))!=Digest(p.Value)))
                throw new IOException("已有文件与安装包冲突，已保留：" + dest);
        }
        byte[] original=hasCore ? File.ReadAllBytes(core) : null, replacement=Resource("core.dll");
        string[] state={id.ToString(), Guid.NewGuid().ToString("N"), hasCore ? Digest(original) : CleanInstall, Digest(replacement)};
        string stage=Path.Combine(SteamRoot,"GTA6-Library-"+state[1]+".tmp");
        var absent=parts.Keys.Where(p=>!File.Exists(Destination(p))).ToArray();
        var directories=new[]{@"millennium",@"millennium\lib",@"millennium\bin",@"millennium\themes"};
        var newDirectories=directories.Where(p=>!Directory.Exists(Destination(p))).ToArray();
        string pending=Path.Combine(stage,"theme");
        Directory.CreateDirectory(pending);
        try {
            File.WriteAllText(Path.Combine(pending,"owner.txt"),state[1]);
            if(hasCore) File.WriteAllBytes(Path.Combine(stage,"original.dll"),original);
            File.WriteAllLines(Path.Combine(stage,"owned.parts"),absent);
            File.WriteAllLines(Path.Combine(stage,"owned.dirs"),newDirectories);
            File.WriteAllLines(Path.Combine(stage,"receipt.txt"),state);
            File.WriteAllBytes(Path.Combine(pending,"library.js"),Module(state,Resource("theme-assets.json")));
            File.WriteAllBytes(Path.Combine(pending,"library.css"),Resource("theme.css"));
            File.WriteAllBytes(Path.Combine(pending,"Millennium-LICENSE.txt"),Resource("Millennium-LICENSE.txt"));
            Directory.CreateDirectory(Path.GetDirectoryName(recovery));
            Directory.Move(stage,recovery);
            foreach(string name in newDirectories) Directory.CreateDirectory(Destination(name));
            Directory.Move(Path.Combine(recovery,"theme"),folder);
            if(hasCore) Write(core,replacement); else PutNew(core,replacement,recovery);
            foreach(string name in absent.OrderByDescending(n=>n.Contains('\\')))
                PutNew(Destination(name),parts[name],recovery);
        } catch {
            if (Directory.Exists(recovery)) Remove(rollbackInstall:true);
            if (Directory.Exists(stage)) {
                ClearOwnedTheme(pending,state[1]);
                foreach(string n in new[]{"original.dll","receipt.txt","owned.parts","owned.dirs"}) File.Delete(Path.Combine(stage,n));
                Directory.Delete(stage);
            }
            throw;
        }
        Console.WriteLine("Installed for " + id + " session " + state[1]);
    }
    // Pre-existing binaries go outside Steam's load paths. The session directory
    // also makes an interrupted uninstall safe to retry.
    static void SaveInactive(string source, string directory, string name) {
        if (!File.Exists(source)) return;
        Directory.CreateDirectory(directory);
        string destination = Path.Combine(directory, name);
        if (!File.Exists(destination)) File.Move(source, destination);
        else if (Digest(File.ReadAllBytes(source)) == Digest(File.ReadAllBytes(destination))) File.Delete(source);
        else throw new IOException("备份目录已有其他文件：" + destination);
    }
    static void Remove(bool rollbackInstall) {
        var state=ReadReceipt();
        string backup=Path.Combine(recovery,"original.dll");
        bool clean=state[2]==CleanInstall;
        string installed=File.Exists(core) ? Digest(File.ReadAllBytes(core)) : CleanInstall;
        if(installed!=state[3] && installed!=state[2] && installed!=CleanInstall) throw new IOException("Millennium changed independently. Keeping recovery data.");
        var parts=RuntimeParts();
        string partList=Path.Combine(recovery,"owned.parts"), dirList=Path.Combine(recovery,"owned.dirs");
        string[] absent=File.Exists(partList) ? File.ReadAllLines(partList) : new string[0];
        string[] dirs=File.Exists(dirList) ? File.ReadAllLines(dirList) : new string[0];
        foreach(string name in absent) {
            if(!parts.ContainsKey(name)) throw new IOException("Unknown file in recovery record");
            string dest=Destination(name);
            if(File.Exists(dest) && Digest(File.ReadAllBytes(dest))!=Digest(parts[name]))
                throw new IOException("文件已被其他程序修改，已保留：" + dest);
        }
        RemoveEntry();
        if (rollbackInstall) {
            if (!clean && installed != state[2]) {
                var original=File.ReadAllBytes(backup);
                if(Digest(original)!=state[2]) throw new IOException("Recovery core checksum mismatch");
                Write(core,original);
            } else if (clean && installed == state[3]) File.Delete(core);
        } else {
            string inactive=Path.Combine(Path.GetDirectoryName(recovery), "GTA6-Library-Backup-"+state[1]);
            // The stock bootstrap shows an error at every Steam launch if its core is missing.
            if (installed == state[3] || installed == CleanInstall) {
                const string loader="wsock32.dll";
                string path=Destination(loader);
                if (!absent.Contains(loader, StringComparer.OrdinalIgnoreCase) && File.Exists(path)
                    && Digest(File.ReadAllBytes(path)) == Digest(parts[loader]))
                    SaveInactive(path,inactive,loader);
                if (installed == state[3]) File.Delete(core);
            }
            if (!clean) SaveInactive(backup,inactive,"millennium.dll");
        }
        foreach(string name in absent) File.Delete(Destination(name));
        ClearOwnedTheme(folder,state[1]);
        ClearOwnedTheme(Path.Combine(recovery,"theme"),state[1]);
        File.Delete(backup); File.Delete(partList); File.Delete(dirList); File.Delete(Path.Combine(recovery,"receipt.txt")); Directory.Delete(recovery);
        foreach(string name in dirs.Reverse()) {
            if(!new[]{@"millennium",@"millennium\lib",@"millennium\bin",@"millennium\themes"}.Contains(name)) continue;
            string path=Destination(name);
            if(Directory.Exists(path) && !Directory.EnumerateFileSystemEntries(path).Any()) Directory.Delete(path);
        }
        Console.WriteLine(rollbackInstall ? "Rolled back incomplete installation" : "Removed GTA VI library interface");
    }
}
