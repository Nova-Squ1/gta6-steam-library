# GTA VI Steam Library

Windows 安装器，为 Steam 库中的 Grand Theft Auto VI 非 Steam 快捷方式添加封面、详情页和双语新闻。安装器自动查找当前用户的 Steam。首次创建快捷方式时，选择本机的游戏启动程序。

![Steam 客户端实机截图：GTA VI 库详情页、栏目导航和精选新闻](docs/images/library-overview.png)

## 新闻订阅

界面提供新闻、Larp、LarpAMD、ReVictory 和 Darner 五个栏目。首次打开需要联网。客户端从 Gitee 下载文章目录和正文，用内置公钥验证目录签名，并校验每个文章包的 SHA-256。此后每 30 分钟检查更新，离线时可阅读已经验证的缓存。订阅地址、分支和公钥见 `distribution.json`。

## 从源码构建

在 64 位 Windows 上安装 Visual Studio C++ 构建工具、CMake、Ninja、Git、Rust、Bun、Node.js、Python 3.11 或更高版本，以及 Pillow 10.1 或更高版本，并确保命令行可以找到这些工具。首次构建需要联网下载固定版本的依赖。

```powershell
python bootstrap.py
.\build-millennium.ps1 configure
.\build-millennium.ps1 build
.\build.ps1
```

生成的安装器位于 `out/GTA6-Library.exe`。默认构建生成通用封面，构建者也可以在 `build/grid-assets` 提供自己的 Steam 库图。主题基于 Millennium v3.7.0，随安装器附上其 MIT 许可。

## 验证

`node verify-feed.mjs` 检查签名、文件校验和离线缓存。构建完成后，可安装 Python Playwright 和 Chromium，再运行 `python verify.py`。该脚本在临时 Steam 库中测试安装、联网阅读和卸载。
