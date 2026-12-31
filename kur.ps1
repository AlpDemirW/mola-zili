# Mola Zili: Windows'a kurar ya da günceller.
#   irm https://raw.githubusercontent.com/GITHUB_KULLANICI/mola-zili/main/kur.ps1 | iex
$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
$depo = if ($env:MOLA_DEPO) { $env:MOLA_DEPO } else { 'GITHUB_KULLANICI/mola-zili' }
$hedef = Join-Path $env:LOCALAPPDATA 'MolaZili'
$zip = Join-Path $env:TEMP 'MolaZili.zip'
Write-Host 'Mola Zili indiriliyor...'
Invoke-WebRequest "https://github.com/$depo/releases/latest/download/MolaZili-windows-x64.zip" -OutFile $zip -UseBasicParsing
Get-Process 'Mola Zili' -ErrorAction SilentlyContinue | Stop-Process -Force
Start-Sleep -Seconds 1
if (Test-Path $hedef) { Remove-Item $hedef -Recurse -Force }
Expand-Archive -Path $zip -DestinationPath $hedef -Force
Remove-Item $zip
Start-Process (Join-Path $hedef 'Mola Zili.exe')
Write-Host 'Kuruldu. Sag alttaki sistem tepsisinde fincan simgesini ara (gizliyse ^ okuna bas).'
