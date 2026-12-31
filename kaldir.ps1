# Mola Zili'ni Windows'tan kaldirir (ayarlar dahil).
Get-Process 'Mola Zili' -ErrorAction SilentlyContinue | Stop-Process -Force
Start-Sleep -Seconds 1
Remove-Item (Join-Path $env:LOCALAPPDATA 'MolaZili') -Recurse -Force -ErrorAction SilentlyContinue
Remove-Item (Join-Path $env:APPDATA 'Mola Zili') -Recurse -Force -ErrorAction SilentlyContinue
Remove-ItemProperty 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Run' -Name 'electron.app.Mola Zili' -ErrorAction SilentlyContinue
Remove-ItemProperty 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Run' -Name 'local.mola.zili' -ErrorAction SilentlyContinue
Write-Host 'Kaldirildi.'
