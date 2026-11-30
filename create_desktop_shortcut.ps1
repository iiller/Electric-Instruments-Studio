param([ValidateSet('onedir', 'onefile')][string]$Mode = 'onedir')
$ErrorActionPreference = 'Stop'
$target = if ($Mode -eq 'onedir') {
    Join-Path $PSScriptRoot 'dist\onedir\Electric Instruments Studio\Electric Instruments Studio.exe'
} else { Join-Path $PSScriptRoot 'dist\onefile\Electric Instruments Studio.exe' }
if (-not (Test-Path -LiteralPath $target)) { throw "请先打包：python build_desktop.py --mode $Mode" }
$shortcutFile = Join-Path ([Environment]::GetFolderPath('Desktop')) 'Electric Instruments Studio.lnk'
$link = (New-Object -ComObject WScript.Shell).CreateShortcut($shortcutFile)
$link.TargetPath = $target
$link.WorkingDirectory = Split-Path -Parent $target
$link.IconLocation = "$target,0"
$link.Description = 'Electric Instruments Studio - 电贝斯与电吉他工作台'
$link.Save()
Write-Output $shortcutFile
