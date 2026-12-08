$ErrorActionPreference = 'Stop'
$build = Join-Path $PSScriptRoot 'build'
$out = Join-Path $PSScriptRoot 'out'
[void][IO.Directory]::CreateDirectory($out)
$compiler = Join-Path $env:WINDIR 'Microsoft.NET/Framework64/v4.0.30319/csc.exe'
python (Join-Path $PSScriptRoot 'stage-theme.py')
if ($LASTEXITCODE) { throw 'Theme staging failed' }
python (Join-Path $PSScriptRoot 'bundle-runtime.py')
if ($LASTEXITCODE) { throw 'Offline runtime packaging failed' }
$resources = foreach ($file in 'theme.js','library.mjs','theme.css','theme-assets.json','runtime-parts.zip') {
    '/resource:' + (Join-Path $build $file) + ',' + $file
}
$exe = Join-Path $out 'GTA6-Library.exe'
$runtime = Join-Path $build 'native/millennium.dll'
$license = Join-Path $PSScriptRoot 'Millennium-LICENSE.txt'
$preview = Join-Path $PSScriptRoot 'preview.html'
$source = Join-Path $PSScriptRoot 'Installer.cs'
$themeSource = Join-Path $PSScriptRoot 'ThemeRuntime.cs'
$shortcutSource = Join-Path $PSScriptRoot 'LibraryEntry.cs'
$artDir = Join-Path $build 'grid-assets'
[void][IO.Directory]::CreateDirectory($artDir)
foreach ($suffix in 'p.jpg','.jpg','_hero.jpg','_icon.ico','_icon.png','_logo.png','.json') {
    $asset = Join-Path $artDir "grid$suffix"
    if (!(Test-Path -LiteralPath $asset)) { throw "Missing artwork: run bootstrap.py before building" }
    $resources += "/resource:$asset,grid$suffix"
}
& $compiler /nologo /codepage:65001 /optimize+ /platform:anycpu /reference:System.Windows.Forms.dll /reference:System.Web.Extensions.dll /reference:System.IO.Compression.dll "/out:$exe" @resources "/resource:$runtime,core.dll" "/resource:$license,Millennium-LICENSE.txt" "/resource:$preview,preview.html" $source $themeSource $shortcutSource
if ($LASTEXITCODE -ne 0) { throw 'C# compilation failed' }

python (Join-Path $PSScriptRoot 'check-package.py') $exe
if ($LASTEXITCODE) { throw 'Distribution privacy check failed' }
