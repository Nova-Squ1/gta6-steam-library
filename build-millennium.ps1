param([ValidateSet('configure','build')][string]$Step='build')
$ErrorActionPreference = 'Stop'
$base = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot 'build'))
$src = Join-Path $base 'source-v3.7.0/Millennium-ec734e11052b3bb0a3027056c26e52cb3d16d350'
$toolsDir = Join-Path $base 'cmake-tools/cmake/data/bin'
$bunDir = Join-Path $base 'tooling/node_modules/bun/bin'
$target = Join-Path $base 'native'
$re2 = Join-Path $base 're2-source/re2-2022-04-01'
$vswhere = Join-Path ${env:ProgramFiles(x86)} 'Microsoft Visual Studio/Installer/vswhere.exe'
$vs = & $vswhere -all -prerelease -products '*' -property installationPath | Where-Object {
    Test-Path (Join-Path $_ 'VC/Tools/MSVC/*/bin/Hostx64/x64/cl.exe')
} | Select-Object -First 1
if (!$vs) { throw 'Missing Visual Studio C++ tools' }
Import-Module (Join-Path $vs 'Common7/Tools/Microsoft.VisualStudio.DevShell.dll')
Enter-VsDevShell -VsInstallPath $vs -SkipAutomaticLocation -DevCmdArguments '-arch=x64 -host_arch=x64'
$env:Path = "$toolsDir;$bunDir;$env:Path"
python (Join-Path $PSScriptRoot 'prepare-source.py') $src
if ($LASTEXITCODE) { throw 'Could not apply fixed-theme sources' }
if ($Step -eq 'configure') {
    cmake -S $src -B $target -G Ninja -DCMAKE_BUILD_TYPE=Release -DCMAKE_C_COMPILER=cl -DCMAKE_CXX_COMPILER=cl -DMILLENNIUM_BUILD_TESTS=OFF -DMILLENNIUM_BUILD_TO_STEAM_PATH=OFF -DCURL_BROTLI=OFF -DCURL_ZSTD=OFF -DMZ_ZSTD=OFF -DMZ_LZMA=OFF "-DFETCHCONTENT_SOURCE_DIR_RE2=$re2"
} else {
    cmake --build $target --parallel 8 --target Millennium
}
exit $LASTEXITCODE
