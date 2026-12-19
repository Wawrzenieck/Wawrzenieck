# Tira um print da TV. Uso: .\print-tela.ps1            (TV da sala)
#                           .\print-tela.ps1 -box       (box da sogra)
param([switch]$box)
$amb = Get-Content "$PSScriptRoot\ambiente.bat" | Where-Object { $_ -match '^set "(TV_SALA|TV_BOX)=' }
$ips = @{}; foreach ($l in $amb) { if ($l -match '^set "(\w+)=(.*)"') { $ips[$matches[1]] = $matches[2] } }
$alvo = if ($box) { $ips['TV_BOX'] } else { $ips['TV_SALA'] }
$adb = "$env:USERPROFILE\platform-tools\adb.exe"; if (Test-Path 'C:\Android\platform-tools\adb.exe') { $adb = 'C:\Android\platform-tools\adb.exe' }
$out = Join-Path $PSScriptRoot "..\print-$(Get-Date -Format yyyyMMdd-HHmmss).png"
& $adb connect $alvo | Out-Null
cmd /c "`"$adb`" -s $alvo exec-out screencap -p > `"$out`""
"Salvo em $out"
